# Render performance: what holds each invariant

CLAUDE.md's "Render performance" states the invariants. Here, for each, what holds it. How a new uniform,
texture, program or per-particle value joins one: `docs/render_adding.md`.

## Frame pipeline

1. `renderFrame` reads both stores with `getState()`, applies the frame-rate cap (`nextFrameSlot`), derives
   the frame's seconds from the real elapsed time (`frameSeconds`) and hands them and the stores to the scene
   as its `SceneInput`, from which alone `advance(dt, input)` assembles the frame.
2. `render` steps the field on the card by two programs ("The step is two programs" below): the first moves the
   matter from its record in one buffer to its next in a second, by transform feedback, and the second writes the
   camera's picture of that move. The main thread sends the step's numbers as uniforms and, when the field grows, the
   newborn alone, which the step first carries through their past (`settle`; docs/scene.md, "The field is born as the
   stream").
3. `render` draws the strokes from the picture's buffer as instanced quads (`QUAD_VERTICES`) into a layer cleared each
   frame, which the fade's one draw adds into the persistent scene FBO of trails (half floats, linear light);
   the orbits' traces, the lattice and the flows go into a layer of lines drawn anew, and while something can
   stand in front of the holes a front FBO and front lines sit beside them. One full-screen composite pass
   does the lens, the blast's light, the title and the film look and lays the front layers over the holes;
   the space sheet is drawn over it while it is on. The blast's echo tables (`prepareEcho`,
   `prepareMovingEcho`) and the coarse grid of the camera's rays (`drawEchoGrid`) are drawn before it, a table
   only when what it holds has moved. So are the nebula's maps of the sky (`prepareNebula`, `nebula_map.ts`), when a
   setting they are laid from has moved: whole in a frame drawn whole, a tile a frame on the page. The bodies drawn by
   passes of their own (`drawBodies`, the rows of `bodies.ts`) are laid before the composite into the layers they share, the
   farthest first (`body_layer.ts`, scene/bodies.md): a galaxy, a star cluster, a supernova and the dust its flash lights, a
   neighbour star, whose gas its own programs step just before the field's (`donor_gas_pass.ts`), and the Earth, from
   pictures another WebGL context paints a strip a frame. Each lays its maps
   and textures anew only when a setting they are laid from has moved. A star system's bodies are drawn before the strokes, into a layer
   with a depth beside it, under which the strokes and the lines are then laid; the composite reads that layer
   (`system_pass.ts`, scene/system_light.md). With Camera Trails off a frame the camera moved in lays the particles' trails whole
   in the strokes' stead, and the fade then drops what the trails held (`steady_trails.ts`, scene/light.md).

4. With Render Scale above 1 or Antialiasing on, the last of these draws goes into a texture and `screen_pass.ts`
   puts it on the canvas (scene/finish.md, "The picture is put on the screen").

## Invariants

- **The scene reads no store, no window and no clock.** `scripts/scene_kinds.mjs` holds its imports. A frame
  depends on its `SceneInput` (settings, whether they are a film's, reduced motion, the device's tilt) with `dt`,
  its seconds; the page keeps the loop, the cap, input and every store write. What the scene cannot make without the
  page, its maker (the page or a film's render) hands it, and it keeps that for a renderer made later: the title's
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
  the uniforms only it reads in its own modules (`SHOW_UNIFORMS`, `SKY_UNIFORMS`, `FILM_UNIFORMS`); a law's GLSL reads none of them, and a show's number a law's light gives way by is handed to the law as a uniform of its own (White Hole to the Horizon Grid, `u_horizonGrowth_given`).
- **The scene's state is in one place.** What a step leaves for a later one on the main thread is a field of
  `own` or an object of `createSceneParts` (`scene.ts`), and `PARTS_KEPT` there says of each whether a film's copy takes it
  whole (`state_copy.ts`, save), every step makes it anew, or the scene is handed it; the `Scene`'s time and readouts are `own`'s. A memo whose output the copy takes keeps
  its key there too (`own.starIndexMade` beside `settings.starTable`, `sheetLaid` beside the merger's table),
  or a seek finds the key of a later frame over the output of its own; one whose output it leaves out (the
  merger's ring, the kick) is worked out again from the same numbers. A module the scene reaches keeps nothing
  from one call to the next at its top level: what one function leaves for another is handed between them
  (the well's rim to `laySheet`), and scratch a call fills is made with the scene (`createMarksWork`,
  `createBeamTrace`, `createRingRatio`), so the two scenes of a film's render share none. `node scripts/lab.mjs
  seek` holds a seek to its play, and `lab.mjs resume` a scene just made to the one whose file it goes on from
  (docs/film_rules/resume.md): what a copy forgets, a seek in the same scene may still find where it was.
- **The renderer's state is in one place too.** A number a frame reads from the one before is a field of `own`
  in `createParticleRenderer` (`particle_renderer.ts`), which its copy takes whole (`save`, `state_copy.ts`): the
  trails' ring, the zoom the layers were drawn at, each layer's `lit` (a `Layer`'s `own`), the fade owed, and the
  keys of the tables it traces or solves (the echo's two tables, the flash's delay field, the ring's energy). The
  card's layers and traces go into the copy beside it; a table drawn from a key is traced, solved or sent again
  from the key put back as the copy goes back (`load`); what the scene hands over by a version is `sent`'s,
  forgotten by a load and sent again from the scene's copy; the star system's layer is drawn again from the frame put back
  (`layAgain`). A new number a later frame reads joins `own`, never a
  `let` of the closure, or a seek shows the last frame's. The places the trails are drawn anew through
  (`steady_trails.ts`) stand outside it, since no film has them: a load forgets them.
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
- **The first script carries the scene and Settings only.** A build takes the shaders' comments and indents out
  (`bareShaders` of `vite.config.ts`: no code may look for either in a shader's text), and a deploy packs it, whole and as a
  difference from the scripts a returning browser holds (`scripts/pack_first.mjs`, `worker/site.mjs`; the zone's
  `shared_dictionary_mode` is `passthrough` for it). A film's stage and the films' card are chunks
  (`mode_chunks.ts`), mounted on first open by `mode_shell.tsx` and `deck/card.tsx`; the page holds of them from
  the start the Films button, the drop and the paste; the film's timeline is a chunk again (`loadFilmTimeline`), and so
  is the library the palette looks in (`loadFilmLibrary`). A new mode
  or dock joins them; a module only a mode imports stays out of the page's own imports. A table only an effect
  reads is a chunk too (the magnetosphere's, the remnant's, the merger's phases: `*_load.ts`; a
  planet's map, a picture, is read so), fetched when the effect is first shown and handed to the scene, which never stalls on one and
  says what the effect does before it comes; a film's render reads it before its first frame.
- **Opening Settings builds nothing.** `SettingsBody` is built once with the page, a part of a category in each idle moment
  (`deck/turns.ts`), so the bar stands and the scene draws while its nine hundred rows come; at once where a card stands or
  the palette has the focus. What reads another category's rows waits for them all (`useAllStand`).
  Each category goes into a detached element of its own that its card takes in (`deck/hosts.ts`; a long task while
  the scene runs makes the next frame jump). The browser builds what it draws a kind of thing with the first
  time it draws one, and the scene's frames wait for it: a row is drawn with nothing a card's first draw
  would build (a slider's ticks are one path, never a gradient), and what the palette's list is drawn with
  is paid as the page loads, two of its lines drawn and changed twice, too faint to see, in the page's first
  idle moment (`drawChangeOnce`, called by `workspace.tsx`). A category not on show stays mounted, in no document, each
  toggle is a leaf bound to its own setting, each slider subscribes to its own through `SettingSlider`, and
  `settings_persistence.ts` writes in idle time.
- **The field is the graphics card's.** Only `scene.measure()`, asked on demand, reads its records back
  (`read` in `field_feedback.ts`). The main thread makes a particle only when the field grows
  (`spawnParticle`, sent once, `fieldBorn`, carried through its past by `settle`); after that the step moves
  it, takes it at a horizon, makes it anew and draws its random numbers. What joins the step is in `docs/render_adding.md`.
- **The step is two programs: the matter's, which knows no camera, and a picture's, one camera's view of what the first
  did** (`matterStepSource` and `pictureStepSource` of `field_step.ts`; `scripts/laws/gates.mjs` holds that the
  first's text names no pose and no number of the picture).
  - **The matter's record** (16 floats, `RECORD_GLSL` of `step_record.ts`): the place and the speed's share, which
    marks the kind; the kept speed and its alpha; the pulse, a shape's claim, the colour and the age, frames since it
    was made or a mark below 0 (`GROWN`, and for the one step after why it was made anew: it left, or which hole took
    it). Then what the step alone knows of the move and tells the pictures (`told`, `rushed`): where a horizon met it,
    or round a pair that moves or spins its speed in the coordinates and its clock; how much of the frame its pieces ran
    out before.
  - **The picture's program reads** that record before the step (its place) and after it, the picture's own last solve of
    each image's light time (`lightLeft`, the one part of a picture the next step's reads back), the step's numbers as
    the first had them, and what is the camera's: its pose now and the frame before, the lens, the sheet, the near
    body's ball. What a body hides from the camera and the Earth's shadow are its; what a body pulls and takes is the
    first's. **It writes** its record (29 floats, `PICTURE_RECORD_GLSL`): the stroke, the second image's stroke and
    light, the disc's heat, the light left in a ring, where each image's light left it (`leftAt`), `lightLeft`. It moves nothing, and draws no random number the
    next step would miss.
  - **The pull and its rate at the frame's end**, which the images' world line is drawn by, are the picture's to work
    out again from the numbers the step had, not kept (`docs/step_cost.md`, "What sets it").
  - **A second view's picture** is another `FieldView` of `field_feedback.ts` (`createView`, `take`: two buffers of
    `PICTURE_STRIDE`, its vertex arrays over the matter's two buffers and its own last picture, its side, its ring's
    light), drawn by the same compiled program after the matter's draw (`see`) with its own camera's uniforms, its first
    picture told that no light time is kept (`u_afresh` 0). The strokes, the ring's light and the steady trails read the
    view taken; what reads the matter alone (the censuses, `measure()`) needs none.
  - **Steps nobody sees take the first program alone** (a film's walk takes both, film_rules/parts.md): the newborn's past does, all but its last `PAST_SEEN`
    steps, by the first program's text in a loop (docs/past_cost.md, "The past's own program").
  - **The first camera's word on the matter is one**: a shape stands before the camera that laid it, so where it faces
    goes to the step as a number of the shape (`u_shapeEye`), sent from the first view.
- **A view is one thing, and a frame may have two of it** (`SceneInput.second`, a film's inset): the matter is stepped once, and
  what hangs on a camera is laid and drawn once a view.
  - **On the main thread** a view is the parts `VIEW_CARRIED` and `VIEW_LAID` name (`scene.ts`); every other part is the
    matter's. `advance` lays the matter's stages and the first view, then `laySecond` runs the stages of a camera over the same
    matter, the second's parts brought to the first's by `matchState` (`second_view.ts`) as it begins and the step's
    numbers at every step. **A new stage of `advance` that reads the camera joins `laySecond`**, a part it carries
    `VIEW_CARRIED`, and a number of `own` or of the frame that a stage of the matter works out `OWN_OF_MATTER` or `FRAME_OF_MATTER`.
  - **In the renderer** a view is what `makeView` returns: its own `own`, trails, front layers, lines, echo grid, disc map, finish and
    body layers, the star system's `SystemSeen`, the field's `FieldView`. `takeView` puts one in the
    closure's names and its textures on their units, and every pass draws the view taken; what both read
    (the stars' traces, the ring's energy, the tables' keys) is `shared`. A pass that keeps a texture of the picture's
    size holds a set a view (`createViewSets` of `body_layer.ts`), or two views by turns make it anew at every frame.
  - **The second is the whole picture at fewer device pixels**, of the first's CSS pixels, so every length is the same number for
    both; the window is cut from its middle and copied onto the finished first (`drawBeside`).
  - **With one view nothing of the second exists**, no texture, program or number; `scripts/laws/second_view.mjs` holds
    that and that the second moves neither the matter nor the first, and `node scripts/lab.mjs views` that the first's own
    camera seen twice is the same bytes.
  - **A view that begins starts dark**, its light times solved afresh, so a film draws it ahead of the second it is shown at
    until its trails are whole (`layInset`).
  - **Each view has its own pictures of the Earth** (`createGlobe` of `earth_pass.ts`), painted by one painter in turn, on a canvas as
    large as the larger of them, and its camera goes with the Earth's row (`rideEarth` of `scene.ts`). In turn is whole, as a film draws, the
    one place that asks for a second view: the page's picture takes the painter for many frames, so there two views would take it from each other.
- **The step is its parts, and its gates.** A law a scene may leave off is marked in its part's text by lines of its
  gate (`#if STEP_<GATE>`, `#else`, `#endif`, `step_gates.ts`), which the text's variant resolves before ANGLE reads
  it: around the law's calls, or a function's body that only runs under the gate, which then returns what it gives
  at 0; a number the gate keeps at 0 is written 0.0 (`GATE_ZEROS`). With every gate on the text is the one the parts
  write, line for line (`step_hash.mjs`), and `scripts/laws/gates.mjs` holds that a gate off keeps its numbers at 0.
  `field_step.ts`'s header says what a part holds and maps each function to its
  part; `main` there picks the loop a particle takes, and the parts' texts are joined in the order of what
  each reads of those before it. A text two shaders read (the step and a census) is one exported text of its
  part. A part past 400 lines (`scripts/step_parts.mjs`) is cut by what its functions do, its text joined
  where it stood. The matter's globals are the particle's record (`place`, `drift`, `look`, `age`, `told`,
  `rushed`) and its random sequence alone, the picture's its own record: `main` hands a loop a `Fate`
  (`step_record.ts`: why it is made anew, and where) to fill and passes it on to `rebirth`, and the picture's
  `main` hands what it sees on to `stroke` in a `Stepped`; a frame's gas reaches the loop as
  `Gas`; a function that adds to the stroke's shift is handed it. `stroke` reads the `Stepped` it is handed and writes a local where it adds, which costs fewer slots than writing `did.shift`. A loop returns nothing (a returned struct
  doubled the driver's compile, `docs/step_cost.md`, "The step in parts") and is called in one place,
  `main`: the compiler writes a function out again at each call, and a loop of a count it knows once a pass,
  so a loop over the holes runs to `holes`, a number it is not told (`docs/step_cost.md`, "Kerr's law written
  out once"). A law two places of the step need is called in one, a loop of a count the compiler is not told, its
  later round's results handed on in `Stepped`: both images' retarded solve in `seenStroke` (the second image's
  ends for the stroke, docs/scene/front.md), a ridden stroke's two ends' points on the sheet in `stroke`
  (`docs/step_cost.md`, "Both images' retarded solve written out once"). The page and the labs import what they read of the step from `field_step.ts`. A branch on a
  uniform costs a frame's step nothing only where the compiler keeps it a branch: Direct3D's flattens a small one,
  so what it works out runs for every particle, and a value kept for after a loop stays live through it. So what a uniform gates is worked
  out on the main thread (`u_redrawPass`), and what must wait for a loop's end is asked in a branch already taken
  rarely (`rebirth`). `node scripts/lab.mjs hlsl master . --only field.matter,field.picture` shows such a branch
  without the card: ANGLE's HLSL compiled by fxc, the temporaries, divisions and branches kept beside master's.
- **Motion is frame-rate independent.** The scene keeps one time (a film's own seconds, handed beside it, are the
  camera's lean's: docs/film_rules/player.md, "A step holds two times"): `advance` takes the frame's seconds, `dt`,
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
  how): the GLSL reads `u_ringLine_floor`, never `u_ringLine.x`, and `put2` to `put4` send it.
  A texture is on its unit, a row of `TEXTURE_UNITS` (`texture_units.ts`), bound once when it is made, so no
  frame of one view binds one (of two, `takeView` swaps the views' own); `node scripts/lab.mjs units` reads the unit every texture is on at every draw.
- **A buffer transform feedback writes is named by no vertex attribute of the array bound meanwhile**,
  enabled or not, or ANGLE refuses the draw and writes nothing: a program that sums or lays a table by passes
  of points (`trailCuts`, `keepTrails`) keeps a vertex array of its own.
- **A program that takes an integer attribute keeps its array on in every draw**, one that reads nothing of it
  included (the stars' spares): an attribute whose array is off reads its generic value, a float, and WebGL2
  refuses the draw (INVALID_OPERATION) and draws nothing, which a still shows only as what is missing.
- **Every GL resource is created inside `createParticleRenderer`** (its programs by `startRendererPrograms`
  when it is given none), so `webglcontextrestored` rebuilds it all; a new texture, buffer or program belongs
  there. The matter's two buffers and a picture's two grow ×1.5 and keep what they hold (`reserve` in `field_feedback.ts`); the
  orbits' rows are refilled with `bufferSubData`. The resolution follows `PIXEL_BUDGET` (4.5 M device pixels)
  with `MAX_PIXEL_RATIO` 2; a resize, coalesced into one rAF, reallocates only GPU targets and keeps the field,
  since world coordinates do not depend on the viewport. The copies a film seeks to (`save` in the renderer)
  are made by it and go with its context; what the renderer carries from frame to frame joins them
  (`docs/film_rules/player.md`, "Every film seeks").
- **A buffer the card alone writes is hinted `STATIC_COPY`** (the matter's two, a picture's two, the trails' cuts and sums, a copy's):
  under any other hint ANGLE on Vulkan keeps it in the machine's memory, and each step carries the field over the
  bus twice.
- **No render shift**, a defect, the picture's layout shift: its look changes between two frames (light, colour, sharpness,
  detail, a thing's place or size) as neither nature's law nor the viewer's act asks for. The camera backs off and, beside the
  new view, the colours change; a finer map, a painted picture, a quality step or a cheaper law takes over and it
  is seen. Each frame may look right alone: what one still shows (a line, a seam) is an artifact.
  - **A handover** stands where the two agree, or goes by a share that no single step of the viewer's hand carries
    far enough to be seen.
  - **To tell one**, hold the moment and draw stills over small steps of the one thing that moves (the camera's
    distance, zoom, a threshold's key) on both sides of the handover, and compare one place from step to step. A
    copied view (`view_clip.ts`) keeps its `moment`, so two give the ends.
- **The page never waits for a shader.** A cold compile of the composite takes seconds on ANGLE over D3D11,
  the step's minutes (docs/step_cost.md).
  - Programs are handed to the driver together and asked about only after (`startProgram`, then
    `finishProgram`, in `gl_program.ts`). The page makes the renderer once the driver is done (`scene.ready()`,
    `rendererProgramsDone`), live meanwhile, its line counting them (`programsCount`); so does a context restored
    (`restoreContext`, then the page's `awaitPrograms` again). No program is asked about before the driver has taken
    them all (`markSent`, `programsTaken`): an earlier question waits in the driver's queue, and the page with it.
  - **What a scene needs worked out before its first frame is made off the page's thread**: the tables of the hole's
    light by four workers the page's HTML starts before its first script has come (`earlyPage` of `vite.config.ts`), kept in the
    browser for the next visit (`table_worker.ts`); `scene.ready()` waits for them. `ready(true)`, and Node, make them in place.
  - **What the driver has made outlives the browser**: a context asks for `KHR_parallel_shader_compile` in one place,
    `askCompiled`, once its first programs are linked, since Chrome keeps a program linked after that ask in its
    memory alone, not on the disk. A program started later is linked in a context beside first (`program_aside.ts`)
    and here once that one has it. A change is judged by a browser closed by `Browser.close` and started again on
    its profile: a script that asks for the extension before the page's links hides the rule.
  - A film's render waits for them without a GL call that waits (`sceneBuilt` in `film_render.ts`): it asks
    `ready()` until the renderer is made, then `scene.programs()`, which starts the programs the film's frames
    take (`scene.expect`, told by `filmPrograms` of `film_programs.ts` from its settings, its tracks and what
    the viewer has taken over) and counts those the driver has made, until all are, and only then
    `ready(true)`: asked at once, it takes programs the driver is still compiling, and the step's compile
    holds the GPU process past Chrome's watchdog and loses the context. The composite's variants among them
    start beside the renderer's own programs (`startVariantsAhead`). A setting moved over a film that opens a
    program not made is laid once the driver has it (`prepares` of `createFilmPlayer`, `askOverrides` of
    `film_live.ts`), the film going on without it.
  - **No large program is started on speculation**, nor one that waits for nothing: a page closed, reloaded or
    left while the driver still compiles a program holds every tab of the browser until that compile ends
    (Chrome's trace: the GPU process's main thread in `GpuChannel::OnDestroyCommandBuffer`, inside it
    `Program::MainLinkLoadEvent::wait`). So the field's step is built with the laws its settings run alone
    (`step_gates.ts`): a law whose gate is off is out of its text, which then writes what the whole text writes
    to the card compiler's rounding (`docs/step_cost.md`), and the cold page compiles the defaults' variant. A scene with
    no field builds no step (`STEP_NONE`); one turned on comes once its step is compiled, the scene going on meanwhile.
    So does the page's own (`fieldJoins` of `createScene`): its step is the last program a cold driver ends, and the scene is up
    without it, the opening waiting on its star, the last moment before the blast bears the field (`opening.ts`).
    The variants of the scene's first settings (`settingsPrograms` of `scene_programs.ts`) start beside its own programs. The
    flows' programs, which no frame of the defaults draws, are built the first time a frame draws by each
    (`flowReady`, `startFlowProgram`, `startFlowMapProgram`, `startFlowCutProgram`), as the composite's variants are.
  - **A law turned on builds its variant of the step**, started the first frame whose settings turn its gate
    on; the page steps meanwhile with a compiled variant that keeps all it asks, or else with the one it
    stepped with, which leaves the new law out, and `compiling` counts it (the scene's wait line). A frame
    drawn whole steps with its own variant alone; a film's render waits for all its frames take before the
    first (`scene.expect`).
  - A program an effect builds on first use is asked of the driver (`programDone`) before it is taken: on the
    page a frame that wants it while the driver compiles it, or before it is started (which that frame does),
    draws without the part, through the parts a variant keeps (`VARIANT_FALLBACK`). A scene asked `ready(true)`
    (a film's render, the film mode, the labs) has its renderer draw every frame whole (`drawWhole`), so a
    film's frame shows every part it sets, but what a body of the shared layers leaves out
    (scene/bodies.md, "Bodies lie in layers by their side of the centre, the farthest first").
  - **The newborn's past has a program of its own** (`pastVariants` of `field_feedback.ts`), started beside the frame's
    two. No first frame waits for it: until it is there the page's
    past takes the frame's first program, the same matter to the compiler's rounding. A film waits for it, as for every program
    of its frames, so its bytes never hang on when a compile ended, and cuts it into the same draws every time, so nor do
    they on the card's pace (scene/birth.md, "The field is born as the stream").
  - **A page opened on a film starts its scene's programs once the film is out of the way** (`afterFilm` of
    `film_first.ts`: closed, ended or not opened): compiled beside the film's, for a picture behind it, they held it
    back.
  - A long task on a cold page is named by the GL call it sits in (a wrapper of `getProgramParameter` tells
    `LINK_STATUS` and the program) before the driver is blamed; `readout().compiling` says whether the last
    frame left a part out, and before the first frame how many of the scene's programs the driver still
    compiles.
- **The loop runs only while it is visible**: `syncLoop` stops it while the scene is paused, the tab hidden or
  the context lost.
- **The renderer calls WebGL2 directly**; a browser without it gets the message in `particle_canvas.tsx`.
  Every program is built as GLSL ES 3.00: `startProgram` puts `MODERN_VERTEX` and `MODERN_FRAGMENT` over a text with no
  `#version` of its own, since in 1.00 `gl_FragCoord` is mediump, half a float's bits, and a card that holds to it reads
  one column twice past 1024. `lab.mjs shaders` fails on a program of 1.00. `startProgram` makes
  `sampler2D` and `samplerCube` highp in every one too: by default they are lowp, and a table of full floats comes back in
  16 bits.
