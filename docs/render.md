# Render performance: what holds each invariant

CLAUDE.md's "Render performance" states the invariants. Here, for each, what holds it and how a new uniform,
texture, program or per-particle value joins it.

## Frame pipeline

1. `renderFrame` reads both stores with `getState()`, applies the frame-rate cap (`nextFrameSlot`), derives
   the frame's seconds from the real elapsed time (`frameSeconds`) and hands them and the stores to the scene
   as its `SceneInput`, from which alone `advance(dt, input)` assembles the frame.
2. `render` steps the field on the card: the step's vertex shader reads each particle's record
   (`step_record.ts`) from one buffer and transform feedback writes the next into a second. The main thread
   sends the step's numbers as uniforms and, when the field grows, the newborn alone, which the step first
   carries through their past (`settle`; docs/scene.md, "The field is born as the stream").
3. `render` draws the strokes from that buffer as instanced quads (`QUAD_VERTICES`) into a layer cleared each
   frame, which the fade's one draw adds into the persistent scene FBO of trails (half floats, linear light);
   the orbits' traces, the lattice and the flows go into a layer of lines drawn anew (a flow or the stars'
   traces whose image the rays sweep first cut by a pass of points its transform feedback keeps, `trailCuts` of a
   flow's particles, `orbitCutVertexShaderSource` of the traces FLOW_SEGMENTS stretches a trail, their trails'
   asks summed by passes of points the same way and a table drawn from the sums, which one draw of their spares
   an image searches, `cutTrails`: a buffer a feedback writes is named by no vertex attribute of the array bound
   meanwhile, enabled or not, or ANGLE refuses the draw and writes nothing, so the sums' and the table's programs
   keep arrays of their own; a program that takes an integer attribute keeps its array on in every draw, one
   that reads nothing of it included (the stars' spares): an attribute whose array is off reads its generic
   value, a float, and WebGL2 refuses the draw (INVALID_OPERATION) and draws nothing, which a still shows only as
   what is missing (F39's spares, 13.12.2026); a star's spare reads its stretch from the ring of traces the table's texture holds
   below its bands and the flows' paths, laid a row at a time as `keepRow` lays it in the ring's buffer, `putRecords`; a
   flow under Gravity Pace reads its path from two rows of its own between the bands and the ring, `RECORDS_FROM` in
   `flows.ts`, laid by `putPath` when `layPath` lays it anew, never each frame), and while something can
   stand in front of the holes a front FBO and front lines sit beside them. One full-screen composite pass
   does the lens, the blast's light, the title and the film look and lays the front layers over the holes;
   the space sheet is drawn over it while it is on. While a blast's echo is drawn round a pair, a pass of
   128 by 128 texels first traces the table of the blast's light (`prepareEcho`, `echoTable` in
   `blast_echo.ts`) when the pair's shape it holds is not the frame's, which a still pair never asks again.
   Round a pair that moves or spins the table lies over the dust's sheet, 256 by 128 texels (`prepareMovingEcho`,
   `blast_echo_moving.ts`), traced when the pair as it stood at the blast, or the sheet, has moved a
   ten-thousandth in the sheet's own frame, which a camera turning about itself leaves alone, and its composite
   is the variant with `ECHO_MOVING` too (bit 8, beside `BLAST_ECHO` only). That variant draws first, with
   `u_echoGrid_pass` 1, the coarse grid of the camera's rays (`drawEchoGrid`, F30) into a texture of half the view each
   way, which it reads after, on a unit of its own (`echoGrid`), which the program's sampler of it leaves for
   another while the grid is drawn into; the Sheet Marks' table became rows of the pair's clock's texture to free
   it (`CLOCK_MARKS_ROW`). The lines' table (F39) holds a unit of its own (`lineTable`), read by the line programs
   as words, an integer sampler that takes no texture of another kind; the jets' two tables became one texture of
   two bands to free it. The bloom's levels are the mip levels of one texture (`sizeFinish`): a pass draws into
   level k and reads k - 1, the texture's base and top level set to it, and each level keeps its own size, half
   the one above rounded up, in the corner of its mip level, read through its share of it (`levelAt` in
   `finish_shaders.ts`). The photons', the beams' and the field ring's tables are blocks of one texture
   (`PhotonTables`).
   `node scripts/lab.mjs units` reads the title's unit, the table's, the light time's and the unit textures are
   made on at every draw.

## Invariants

- **The scene reads no store, no window and no clock.** `scripts/scene_kinds.mjs` holds its imports. A frame
  depends on its `SceneInput` (settings, reduced motion, the device's tilt) with `dt`, its seconds; the
  page keeps the loop, the cap, input and every store write. What the scene cannot make without the page, its
  maker (the page or a film's render) hands it, and it keeps that for a renderer made later: the title's
  sprite (`useTitle`, drawn by `title_draw.ts`), a planet's map (`setPlanetMap`), a shape's places
  (`setShape`). So the title changes at a frame, never when a font loads; a new thing of that sort is handed
  the same way. What plays out in time is a pure function of a clock setting: a supernova of the Blast Clock
  (`blast.ts`), a struck horizon of the Ringdown Clock (`ringdown.ts`), a title of how far it has arrived and
  left (`title_life.ts`); a new one joins them as a setting on a clock, which a film, the panel or an agent
  moves. Random numbers come from the scene's seeded generators, one for each subsystem seeded from the seed and
  its name (`createStreams`, `random.ts`), and the step draws its own from the particle's number, the step's
  and the seed, a stream for each decision (`STREAMS`, `step_chance.ts`), which is what lets a film render
  the scene in a plain loop (scene/birth.md, "Each draw of chance is a stream of its own").
- **The modules the scene reaches are laws or show**: the kinds, the joints and what each may import are
  `scripts/scene_kinds.mjs`'s header and lists. A law that needs something of the show is handed it by a
  joint: the step's runner (`field_feedback.ts`, a law) is handed the step's text and what a step may claim
  (`FieldClaims`, a shape's census of `shape_census.ts`) by the renderer. The joints (`scene.ts`, the
  renderer, `field_step.ts` and `composite_shader.ts`) hold neither a law nor a show of their own: a stage of `advance` hands its numbers to the
  law's module (`stepFrameClock` of `units.ts`, `layLensTrace` of `lens_trace.ts`, `stepTheStars` of `orbiters.ts`)
  and the show's (`layTitle`, `layShape`, `layFilm`, `layWhiteHole`) and works none of them out itself, and the composite's show declares
  the uniforms only it reads in its own modules (`SHOW_UNIFORMS`, `SKY_UNIFORMS`, `PLANET_UNIFORMS`, `FILM_UNIFORMS`); a law's GLSL reads none of them, and a show's number a law's light gives way by is handed to the law as a uniform of its own (White Hole to the Horizon Grid, `u_horizonGrowth_given`).
- **The scene's state is in one place.** What a step leaves for a later one on the main thread is a field of
  `own` or an object of `carried` in `createScene` (`scene.ts`), which a film's copy takes whole
  (`state_copy.ts`, save); the `Scene`'s time and readouts are `own`'s. A memo whose output the copy takes keeps
  its key there too (`own.starIndexMade` beside `settings.starTable`, `sheetLaid` beside the merger's table),
  or a seek finds the key of a later frame over the output of its own; one whose output it leaves out (the
  merger's ring, the kick) is worked out again from the same numbers. A module the scene reaches keeps nothing
  from one call to the next at its top level: what one function leaves for another is handed between them
  (the well's rim to `laySheet`), and scratch a call fills is made with the scene (`createMarksWork`,
  `createBeamTrace`, `createRingRatio`), so the two scenes of a film's render share none. `node scripts/lab.mjs
  seek` holds a seek to its play.
- **The renderer's state is in one place too.** A number a frame reads from the one before is a field of `own`
  in `createParticleRenderer` (`particle_renderer.ts`), which its copy takes whole (`save`, `state_copy.ts`): the
  trails' ring, the zoom the layers were drawn at, each layer's `lit` (a `Layer`'s `own`), the fade owed, and the
  keys of the tables it traces or solves (the echo's two tables, the flash's delay field, the ring's energy). The
  card's layers and traces go into the copy beside it; a table drawn from a key is traced, solved or sent again
  from the key put back as the copy goes back (`load`); what the scene hands over by a version is `sent`'s,
  forgotten by a load and sent again from the scene's copy. A new number a later frame reads joins `own`, never a
  `let` of the closure, or a seek shows the last frame's.
- **The per-frame path allocates nothing.** `frame`, `settings` and `composite` are made once with the scene,
  the page's `input` once in the effect, all mutated in place; new per-frame data is a field of them or a
  preallocated typed array, and no closure is made a frame. A number allocates too: V8 boxes one written to a
  module-level `let`, and one handed to or returned by a function it does not fold into its caller. So scratch
  numbers live in a module's `Float64Array` (`sums`, `place` in `magnetosphere.ts`) and reach hot helpers and
  come back through it, even to a function small enough to be folded in, which V8 folds in one scene and not
  another (the stars' `sphereMet` round two holes); a hot loop's body is written inside its function, never at
  a module's top level (run once, in the interpreter); `Math.hypot` of three numbers allocates their list; an
  index is never a negated number (`-0` throws the function's compiled code away). The heap's counts miss this: count the young heap's
  collections over the frames with a `PerformanceObserver` of `gc` entries
  (`scripts/magnetosphere/lay_bench.mjs`), and `node --trace-deopt` names a function compiled and thrown away.
- **React never renders per frame.** The loop reads stores by `getState()` and writes one only when a value
  changes, throttled (`measuredFps` every 500 ms); every `set()` wakes every subscriber, `syncLoop` included.
  A live value is shown by a leaf subscribed through a narrow selector (`MeasuredFps`; the timeline's
  `Playhead` and `LaneValue` for the film's time, reported a few times a second); large components
  (`ControlPanel`) never subscribe to one.
- **The first script carries the scene and Settings only.** The film and Mandelbrot modes are chunks
  (`mode_chunks.ts`), mounted on first open by `mode_shell.tsx`, which holds what the page needs of them from
  the start (the Films button, the drop); the film's timeline is a chunk again (`loadFilmTimeline`). A new mode
  or dock joins them; a module only a mode imports stays out of the page's own imports. A table only an effect
  reads is a chunk too (the magnetosphere's, the jets', the remnant's, the merger's phases: `*_load.ts`; a
  planet's map, a picture, is read so), fetched when the effect is first shown and handed to the scene, which never stalls on one and
  says what the effect does before it comes; a film's render reads it before its first frame.
- **Opening Settings builds nothing.** `SettingsBody` is built once with the page, before the first frame, in
  a detached element the open panel attaches (a long task while the scene runs makes the next frame jump). A
  category not on show stays mounted and hidden, each toggle is a leaf bound to its own setting, each slider
  subscribes to its own through `SettingSlider`, and `settings_persistence.ts` writes in idle time.
- **The field is the graphics card's.** Only `scene.measure()`, asked on demand, reads its records back
  (`read` in `field_feedback.ts`). The main thread makes a particle only when the field grows
  (`spawnParticle`, sent once, `fieldBorn`, carried through its past by `settle`); after that the step moves
  it, takes it at a horizon, makes it anew and draws its random numbers. What joins the step:
  - a per-particle value: a float of the record (`FIELD_FLOATS`, `FIELD_VARYINGS` and the offsets in
    `step_record.ts`; `send` in `field_feedback.ts`); one the next step reads back is an attribute of the step's
    vertex array too (`a_lightLeft`, F43), whose location is one no program that reads the same array takes (all
    16 locations a context is sure of hold one since F43, so it shares the ring deposit's), and `lab/step.js`
    binds it as the page does;
  - a slider the step takes unchanged: its key in `STEP_COPIES` (`step_numbers.ts`), which makes it a number of
    `StepSettings` and of `u_step` under the store's key, read as `s_<key>`, and copies it in `advance`; a number
    worked out from several: a name in `STEP_WORKED`, its field in `StepSettings`, its resting value in
    `createStepSettings` and its line in `advance`; a number each hole has: a row of the bodies' table
    (`BODY_TABLE` of `step_numbers.ts`), naming each body's `StepSettings` key, read as `b_<name>(k)` for body k
    (the main hole 0) and the main body's as `s_<key>`, its rows in `u_step` after the rest;
  - an effect's own numbers, sent only while it is on: a packed uniform of its own (`u_shape`, `u_gas`), its
    numbers named once in the `packed` list of `step_numbers.ts` and filled by its part's function
    (`fillShape`, `fillGas`), which `shape_census.ts` and `field_feedback.ts` send; one another program reads too is a row instead
    (`u_ride` of `RIDE_ROWS`, filled by `fillRide` through `fill4`). Each component is read by its name;
  - what a particle leaves for the rest of the scene: a value of its record that a pass adds into a texture,
    as the ring's light does (`lightRing`);
  - work only some particles need stays in the step: a pass of its own over the records costs some 107 µs at
    200 000 on RTX whatever it does, and points into a texture, which ANGLE on Direct3D draws through a
    geometry shader once the shader writes `gl_PointSize`, more (`docs/step_cost.md`, "A pass of its own
    over the field"). A variant timed is drawn too, a still against the build before: a draw that writes
    nothing times as a cheap one.
- **The step is its parts.** `field_step.ts`'s header says what a part holds and maps each function to its
  part; `main` there picks the loop a particle takes, and the parts' texts are joined in the order of what
  each reads of those before it. A text two shaders read (the step and a census) is one exported text of its
  part. A part past 400 lines (`scripts/step_parts.mjs`) is cut by what its functions do, its text joined
  where it stood. The shader's globals are the particle's record (`place`, `drift`, `look`, `segment`,
  `style`, `deposit`, `rushed`) and its random sequence alone: `main` hands a loop a `Stepped`
  (`step_record.ts`) to fill and passes it on to `rebirth` or `stroke`; a frame's gas reaches the loop as
  `Gas`; a function that adds to the stroke's shift is handed it. `stroke` reads the `Stepped` it is handed and writes a local where it adds: writing `did.shift` there cost the step 11 slots and 8 of math more than a local copy (`lab.mjs hlsl`, F29). A loop returns nothing (a returned struct
  doubled the driver's compile, `docs/step_cost.md`, "The step in parts") and is called in one place,
  `main`: the compiler writes a function out again at each call, and a loop of a count it knows once a pass,
  so a loop over the holes runs to `holes`, a number it is not told (`docs/step_cost.md`, "Kerr's law written
  out once"). A law two places of the step need is called in one, a loop of a count the compiler is not told, its
  later round's results handed on in `Stepped`: both images' retarded solve in `seenStroke` (the second image's
  ends for the stroke, docs/scene/front.md), a ridden stroke's two ends' points on the sheet in `stroke`
  (`docs/step_cost.md`, "Both images' retarded solve written out once"). The page and the labs import what they read of the step from `field_step.ts`. A branch on a
  uniform costs a frame's step nothing only where the compiler keeps it a branch: Direct3D's flattens a small one,
  so what it works out runs for every particle, and a value kept for after a loop stays live through it. E22's
  passes cost the step 4 to 7% so, a division by a uniform after `stepSpace`; what the uniform gates is worked
  out on the main thread (`u_redrawPass`), and what must wait for a loop's end is asked in a branch already taken
  rarely (`rebirth`). `node scripts/lab.mjs hlsl master . --only field.step` shows such a branch
  without the card: ANGLE's HLSL compiled by fxc, the temporaries, divisions and branches kept beside master's.
- **Motion is frame-rate independent.** The scene keeps one time: `advance` takes the frame's seconds, `dt`,
  and works out `frameScale` (60 Hz frames, capped at 6 on the page) for what the step reads a frame at a
  time; `frame_pacing.ts` treats a one-off stall as a normal frame. What `advance` moves itself is solved
  over the step, so a second in 60 frames ends where it does in 240 (`scripts/laws/world.mjs`, "One time"):
  the hole's spring in closed form, a lag as 1 - e^(-dt / lag), the pair's phase and precession integrated
  over Peters' closing. The holes' speeds and Scale Flight's pace are the means over the step, which carry
  what moves with them by exactly the step's move. Trails keep
  e^(-rate frameScale) of their light a frame, the rate Trail Fade's for a 60 Hz frame (`trailRate`), the
  fade owed taken in one draw once it comes to a halving (`trailCarried`). A particle is a disc sweeping a
  capsule over the frame and lays on it the light it gives off over the frame, whatever its speed: Light
  Energy for each device pixel of its disc and 60 Hz frame, times the frame's share of one and the mean of
  the trails' fade over it, so a trail holds the same light at any refresh rate. Strokes add in linear light
  (`ONE, ONE`); a particle standing still lays its light on its disc (docs/scene.md, "A particle's light
  adds").
- **The composite shader is gated effect by effect.** It runs for every device pixel every frame; with no
  clock running only the lens, the shadow, the ring, the background stars and, while something can stand in
  front of the holes, the front layers (`u_front`) work. A new effect sits behind its uniform the same way.
- **Uniforms go through the dirty-checked setters** (`gl_uniforms.ts`, which the renderer and the sheet's two
  programs send through). A plain uniform, a number or a vector that is one thing (a place, a direction, a
  colour), goes through `setUniform1f` to `setUniform4f`. A vector of separate numbers (a radius, a share, a
  rate) is a row of a table beside its shader (`LENS_ROWS`, `SHEET_ROWS`, `FLOW_ROWS`; `uniform_rows.ts` says
  how): the GLSL reads `u_ringLine_floor`, never `u_ringLine.x`, and `put2` to `put4` send it. A new uniform
  of the composite is a row of its part's table (`composite_*.ts`), or is declared among its part's (a part
  of the show's in its `*_UNIFORMS`, what the parts share in `composite_shader.ts`) and named in
  `COMPOSITE_UNIFORMS`. One that carries a setting unchanged is `u_<key>`, a float under the store's key, the
  key's place in its part's list (`OWN_SENT` of `composite_shader.ts` for the laws', `DUST_SENT` and
  `TITLE_SENT` of `composite_show.ts`, `SKY_SENT`, `PLANET_SENT`, `FILM_SENT`), which `COMPOSITE_SENT` gathers, its
  declaration and its send: `composite` sends the list in one loop through `setUniform1f`, allocating
  nothing, and the lists lead `COMPOSITE_COPIES` (`TITLE_COPIES`) that `copyFrameSettings` copies into the frame
  (`docs/settings.md`, "A new setting"). Its floor, its ceiling or its scale to device pixels (`u_pixelRatio`) is
  taken where the GLSL reads it, under the effect's gate as every read of it is: the loop sends it whether the
  effect is on or not, and the dirty check sends nothing while it holds. A new texture takes its unit as a row of
  `TEXTURE_UNITS` (`texture_units.ts`), the one place a unit's number is written, a unit no other texture takes,
  bound once when it is made (G18), so no frame binds one: a texture made anew is bound as it is made (the
  bloom's, when the view's size changes), and a pass that reads one level of a texture and draws another sets
  its base and top level. All 32 a context is sure of are taken, so a new texture a program reads gets its unit
  where two tables of one format no pass draws into become one texture (the jets' motion and energy, two bands
  of one; a neutron star's lean, the last row of the merger's table; the Sheet Marks' table, rows below the
  pair's clock's); a texture no shader reads (`copyTarget`'s) is made on `make`, which no sampler points at, and
  left unbound. A texture the field's step or a line program reads is
  sent before the step, not in the composite pass alone, which a frame that is not shown skips.
- **Every GL resource is created inside `createParticleRenderer`** (its programs by `startRendererPrograms`
  when it is given none), so `webglcontextrestored` rebuilds it all; a new texture, buffer or program belongs
  there. The field's two buffers grow ×1.5 and keep what they hold (`reserve` in `field_feedback.ts`); the
  orbits' rows are refilled with `bufferSubData`. The resolution follows `PIXEL_BUDGET` (4.5 M device pixels)
  with `MAX_PIXEL_RATIO` 2; a resize, coalesced into one rAF, reallocates only GPU targets and keeps the field,
  since world coordinates do not depend on the viewport. The copies a film seeks to (`save` in the renderer)
  are made by it and go with its context; what the renderer carries from frame to frame joins them
  (`docs/film_rules/player.md`, "Every film seeks").
- **The page never waits for a shader.** A cold compile of the composite takes seconds on ANGLE over D3D11,
  so programs are handed to the driver together and asked about only after (`startProgram`, then
  `finishProgram`, in `gl_program.ts`). The page makes the renderer once the driver is done (`scene.ready()`,
  `rendererProgramsDone`), live meanwhile, its line counting them (`programsCount`); so does a context restored
  (`restoreContext`, then the page's `awaitPrograms` again). A film's render waits for them without a GL call
  that waits (`sceneBuilt` in `film_render.ts`): it asks `ready()` until the renderer is made, then
  `scene.waiting()`, which starts every program a frame drawn whole may take and counts those the driver still
  compiles, until 0, and only then `ready(true)`. Asked at once, `ready(true)` made the renderer on programs the
  driver was still compiling: since F43 the step's compile of minutes held the GPU process past Chrome's watchdog,
  the context was lost, and from 13.12.2026 every preview ended "its shaders did not build". A new program joins
  `startRendererPrograms`, or, when an effect builds it on first use, starts with the first frame that wants it;
  a small one (some 30 KB of text at most, done a second after it starts) also in the renderer's `prepare`,
  which the page calls a few seconds after the scene is up: the still pair's echo table, the photons', the
  marks', the trails' brightest. **No large program is started on speculation**, nor one that waits for nothing:
  a page closed, reloaded or left while the driver still compiles a program holds every tab of the browser until
  that compile ends, the GPU process waiting for it to let the context go (15.12.2026, a probe that reloads,
  closes or leaves the page in headless Chrome: a second tab drew no frame for 17.4 s at a reload 20 s past the first frame, three
  composite variants of 316 KB of text still compiling; for over 40 s with the past's step compiling, and at a
  tab closed 40 s in, fifteen programs compiling; none over 11 ms on `a0d93144`, whose programs were done by then;
  with none in flight, 567 ms at a reload, 117 ms at a closed tab, 6 ms at a page left). Chrome's trace names the wait: the GPU process's main thread in `GpuChannel::OnDestroyCommandBuffer`,
  inside it `Program::MainLinkLoadEvent::wait`. **Still open**: the scene's own programs compile for minutes on a
  cold load (the step's, docs/step_cost.md), and a page reloaded, closed or left meanwhile holds every tab till
  they are done: a page left 3 s into a cold load held that thread 160.9 s (145.5 s of it in that wait), and a
  tab of another window drew no frame for 170 to 247 s; only a step that compiles in seconds ends it. A render
  starts them all before its first frame
  (`waiting`, `startLarge`), in the order the page's defaults first draw them (`VARIANT_ORDER`).
  A program an effect builds on first use is asked of the driver (`programDone`) before it is taken: on the page
  a frame that wants it while the driver compiles it, or before it is started (which that frame does), draws
  without the part, through the parts a variant keeps (`VARIANT_FALLBACK`), the echo's light straight while its
  table's program compiles, no photons or marks till theirs is done. A scene asked `ready(true)` (a film's
  render, the film mode, the labs) has its renderer draw every frame whole (`drawWhole`), waiting for such a
  program, so a film's frame always shows every part it sets; a render has started and waited for every one
  first, so none of its frames waits. **A new variant** is a part's bit in `compositeVariantSource` and in
  `composite`'s wanted parts, its sums in `VARIANT_FALLBACK` and its place in `VARIANT_ORDER`, by what the
  defaults draw first; **a new program an effect builds on first use** starts with the frame that wants it and in
  `startLarge` (or `startSmall`, which `prepare` runs, where it is small), is counted by `waiting`, is taken
  through `programDone` unless the frame is whole, and is dropped in `dispose`. On a cold page (RTX,
  11.12.2026) the traced disc set 10 s after the first frame was drawn 8.9 and 11.4 s later with no task of
  50 ms meanwhile at 180 frames a second, where the page had stood frozen 12.1 and 18.1 s for it; the
  opening's echo, frozen 9.3 and 10.5 s at the first frame, now comes some ten seconds in. A long task on a
  cold page is named by the GL call it sits in (a wrapper of `getProgramParameter` tells `LINK_STATUS` and
  the program) before the driver is blamed; `readout().compiling` says whether the last frame left a part out,
  and before the first frame how many of the scene's programs the driver still compiles (it read 0 there before
  15.12.2026, and `bench.mjs page` timed pages that drew nothing). A program that only does faster what another
  does is waited for by nothing, a render included, and starts only where it would pay: the step of the
  newborn's past (some twenty minutes of cold compile since F43) starts with a past the frame's step takes
  longer over than that (`PAST_PROGRAM_FROM`), and the frame's step takes the past until the driver has it
  (`startPast` in `field_feedback.ts`).
- **The loop runs only while it is visible**: `syncLoop` stops it while the scene is paused, the tab hidden or
  the context lost.
- **The renderer calls WebGL2 directly**; a browser without it gets the message in `particle_canvas.tsx`. The
  composite and the sheet are GLSL ES 1.00. The step, the ring's light passes and the programs that fade and
  stamp strokes (two targets a draw) are 3.00; their vertex shaders, written as the others are, are read as
  3.00 through `MODERN_VERTEX`.
