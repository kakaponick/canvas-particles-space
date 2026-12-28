# Render performance: how a new thing joins

How a new per-particle value, step number, uniform, texture or program joins the invariants `docs/render.md`
holds. Read it when adding one of these.

## The step

What joins the field's step (`docs/render.md`, "The field is the graphics card's"):

- a per-particle value: what the particle is or does is a float of the matter's record (`FIELD_FLOATS`,
  `FIELD_VARYINGS`, `RECORD_GLSL` and the offsets in `step_record.ts`; `send` in `field_feedback.ts`), what a camera
  sees of it one of a picture's (`PICTURE_FLOATS`, `PICTURE_VARYINGS`, `PICTURE_RECORD_GLSL`), which a view pays for
  and the newborn's past does not. What the step alone knows and a picture needs is told in the matter's (`told`), only
  where the picture cannot work it out from the two records and the step's numbers. One the next step reads back is an
  attribute of the vertex arrays too, whose location is one no program that reads the same array takes (all 16 locations
  a context is sure of hold one, so `a_lightLeft` shares the ring deposit's); `lab/step.js`, `step_pair.mjs` and
  `steady_trails.ts` lay the records out as the page does;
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
- what a particle leaves for the rest of the scene: a value of its picture's record that a pass adds into a texture,
  as the ring's light does (`lightRing`);
- work only some particles need stays in the step's two programs: a pass of its own over the records costs some 107 µs at
  200 000 on RTX whatever it does, and points into a texture, which ANGLE on Direct3D draws through a
  geometry shader once the shader writes `gl_PointSize`, more (`docs/step_cost.md`, "A pass of its own
  over the field"). A variant timed is drawn too, a still against the build before: a draw that writes
  nothing, or did not build and is drawn by its fallback, times as a cheap one.

## A uniform of the composite

(`docs/render.md`, "Uniforms go through the dirty-checked setters".)

A new uniform of the composite is a row of its part's table (`composite_*.ts`), or is declared among its part's
(a part of the show's in its `*_UNIFORMS`, what the parts share in `composite_shader.ts`) and named in
`COMPOSITE_UNIFORMS`. One that carries a setting unchanged is `u_<key>`, a float under the store's key, the
key's place in its part's list (`OWN_SENT` of `composite_shader.ts` for the laws', `DUST_SENT` and `TITLE_SENT`
of `composite_show.ts`, `SKY_SENT`, `FILM_SENT`), which `COMPOSITE_SENT` gathers, its declaration
and its send: `composite` sends the list in one loop through `setUniform1f`, allocating nothing, and the lists
lead `COMPOSITE_COPIES` (`TITLE_COPIES`) that `copyFrameSettings` copies into the frame (`docs/settings.md`, "A
new setting"). Its floor, its ceiling or its scale to device pixels (`u_pixelRatio`) is taken where the GLSL
reads it, under the effect's gate as every read of it is: the loop sends it whether the effect is on or not, and
the dirty check sends nothing while it holds.

## A texture

(`docs/render.md`, the same invariant.)

A new texture takes its unit as a row of `TEXTURE_UNITS` (`texture_units.ts`), the one place a unit's number is
written, a unit no other texture takes, bound once when it is made, so no frame binds one: a texture made anew
is bound as it is made (the bloom's, when the view's size changes), and a pass that reads one level of a texture
and draws another sets its base and top level. Of the 32 a context is sure of, none is free; the next
texture a program reads gets its unit where two tables of one format no pass draws into become one texture (the
ring's energy, the last row of the merger's table; the Sheet Marks' table, rows below the
pair's clock's).
A unit holds a texture of each target at once, so a cube map or an array takes the number of a flat texture that
no program reading it reads too (`CUBE_UNITS`, `ARRAY_UNITS`, `VOLUME_UNITS`). A texture no
shader reads (`copyTarget`'s) is made on `make`, which no sampler points at, and left unbound. A texture the field's step or a line program reads is sent before the step, not in
the composite pass alone, which a frame that is not shown skips. `node scripts/lab.mjs units` reads the unit
every texture is on at every draw.

## A program

(`docs/render.md`, "The page never waits for a shader".)

- A new program joins `startRendererPrograms`, or, when an effect builds it on first use, starts with the
  first frame that wants it; a small one (some 30 KB of text at most, done a second after it starts) also in
  the renderer's `prepare`, which the page calls a few seconds after the scene is up. A render starts, before
  its first frame, those its film's frames take (`film_programs.ts`) and no other; a frame that takes one the
  list has not builds it there and then, which the page stands still for, and says so in the console in
  development (`tellMissed`).
- **A new variant** is a part's bit in `compositeVariantSource` and in `compositeVariant` (which `composite`
  and `scene_programs.ts` both ask), its sums in `VARIANT_FALLBACK` and its place in `VARIANT_ORDER`, by what
  the defaults draw first. In `scene_programs.ts` it is its setting in `OPENERS` and its flag in `addPrograms`,
  under `holeSeen` for what is drawn at the hole and `centreSeen` for what is drawn at the centre, since a
  frame may show one without the other. Its sum beside a telescope's sky goes into the lists of
  `scripts/lab/shaders.js` and `scripts/lab/hlsl.js`, or the lab never builds it.
- **A new program an effect builds on first use** starts with the frame that wants it, is counted by
  `waiting`, is taken through `programDone` unless the frame is whole, and is dropped in `dispose`. It joins
  the film's list by its part and count in `PROGRAM_PARTS`, its condition in `frameParts`, its start in
  `partStart`, its setting in `OPENERS` (numbers that only together tell it, as a blast's age, are sampled a
  frame: `BLAST_KEYS`) and its line in `addPrograms`. A film of
  `scripts/laws/film_programs.mjs` that turns it on half way holds that the list has it.
- **A program only the page starts**, behind a switch no film takes (`startSteadyPrograms`), is in no film's list, so the
  labs are told of it by hand: its start is called in `scripts/lab/shaders.js` and, handed on by
  `particle_renderer.ts`, in `scripts/lab/hlsl.js`.
- **A shader several draws share charges every one of them for what it carries**: a varying costs from the corner on
  whether a pixel reads it or not, flat or smooth, and a solve one pass runs holds back every other vertex of its
  program. So what joins a shared shader is timed in a draw that does not use it (the lattice, the traced disc's map,
  the stars' traces), and what only some of its draws need is a variant of the text (`lineFragment(round)`,
  `heldText`) or a pass of its own (`docs/frame_cost.md`, "What sets it").
