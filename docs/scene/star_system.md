# The bodies of a star system

Stars, planets and moons as a list (Star System, `starSystem`): up to `SYSTEM_MOST` bodies that go round the holes, or, with no hole, round the first of them, or pass them once. They pull the holes, each other, the orbiting stars and the field's matter. How they are drawn and what they light is `docs/scene/system_light.md`.

A body that is to pull, take matter or be drawn is a row of this list, and what reads bodies reads the list: a third star, a planet's moon or a passage is an entry, never a code path of its own. The two holes stay the scene's own (Black Hole Size, Companion Size), each with its whole metric.

## One text says the list, and one table its fields

`src/lib/star_system.ts` reads and writes it: JSON of an array, each body with its name and the fields that differ from their defaults, so two lists that say the same are one text. An agent and a film may hand the array itself. `SYSTEM_FIELDS` is the one home of a field's range, step, default, label and hint, which the panel, `describe`, the film's check and the audit read; what a field means stands in `SYSTEM_FIELD_DESCRIPTIONS` (`setting_descriptions.ts`), which the page's first script leaves out.

- A body goes round the centre, or round the body its `round` names. Those that go round one body are laid from the nearest out, each round the centre of mass of all inside it, so a planet outside two stars goes round both; one that only passes (Eccentricity from 1 up) is laid last.
- A list of other names, colours or light on the same orbits (`sameOrbits`) lays nothing anew; any other change lays all of it from its phases.

- A film's track of it eases a body's light, its heat and, in a hole's stead, its Radius from key to key where nothing else differs (`betweenSystems`, read by `trackText` of `film_track.ts`); any other pair of lists switches.

Changes with it: a new field is a row of `SYSTEM_FIELDS`, a field of `SystemBody` and its meaning in `SYSTEM_FIELD_DESCRIPTIONS`; one that moves a body also joins `sameOrbits`.

Checked: `scripts/laws/system.mjs`, "A star system is written one way"; the audit holds every list of a preset and a film.

## A body stands on its orbit or in a hole's stead, and wears a face

**Stands** (`stead`) puts a body on its orbit, or in the main or the second hole's place. There it is that hole with a surface in the horizon's place: the hole's metric, mass, spin and motion, which Black Hole Size and Companion Size set, so its own Mass and orbit are not read.

- Its Radius is the surface's own, in the main hole's shadow radii, and the rim it is seen at is farther out (`steadDepth`, `steadRim` of `hole_stead.ts`, where the floor at 1.5 r_s stands with its yes). `layStead` hands both to what takes matter, hides, lights the sheet or lays lines there.
- `system_motion.ts` flies no body in a stead (`STEAD_MAIN`, `STEAD_SECOND` in `taken`): the hole pulls, bends light and takes matter for it. What the list has going round it goes round the centre.
- **What a horizon shows, a surface does not**: no photon ring is laid or fed round a hole whose stead holds a body (`layRing`), and of the traced disc in the main stead's plane a pixel shows what its ray crosses before it meets the surface (`u_discSurface`).
- A stead counts while its hole has a size (`steadOf`); with none the body goes on its orbit, but a real Earth that is the list's first stands as a hole of its own Mass would (`STANDS_FIRST`). One body to a stead: the reader refuses a second.

**Face** (`face`) says what draws it: a star or a world by its Temperature, a neutron star ([neutron_star.md](neutron_star.md)), a planet that wears a map ([planet.md](planet.md)), a star seen near ([sun.md](sun.md)), the real Earth ([earth.md](earth.md)), painted by a painter of its own for one row, or a neighbour star that feeds what it goes round ([neighbour_star.md](neighbour_star.md)), whose lobe holds its Radius in. A face's look is settings of the scene, one look for every body that wears it, and gates on the list: `'starSystem=neutron'` is open while a body has that face (`readGate`).

Changes with it, for a new face:

1. an option of `face` and a `FACE_` number of `system_light.ts`, its numbers laid a body and an image at a time in `layStarSystem`;
2. a fragment shader joined from the list's own parts (`BODY_FACE_GLSL`, `BODY_EDGE_MAIN`, `BODY_SENT_MAIN` of `system_shaders.ts`, as `neutron_shaders.ts`; a face told place by place and lit by the list's stars, `BODY_PLACE_MAIN` and `WORLD_LIGHT_GLSL` too, as `planet_shaders.ts`; `BODY_GROUND_GLSL` for one that asks for its ground at places of its own choosing, `bodyAsideMain` for one with gas round it, as `sun_glsl.ts`) and its program in `system_pass.ts`, which draws it in the list's order into the shared layers;
3. a part of `PROGRAM_PARTS` and a digit of the list's answer in `scene_programs.ts`, so a film waits for that program alone;
4. the category's switch (`turn: { face }` of `settings_categories.ts`), which adds such a body and takes them all away, and `FACED` of `scripts/gates.mjs`.

## The bodies move by one law with the orbiting stars

`src/lib/system_motion.ts` integrates them on the main thread (its header is the law whole, with the simplification it carries and its dated yes). Units: the main hole's Schwarzschild radii before it grew, its masses, light's speed; places are counted from the holes' centre of mass, the **centre**.

- The holes move a body as they move a star: on the pair's metric at nature's knobs, else by `bodyPull`, Kerr's turn and clock among it.
- **A body pulls in its own frame** (`pullIn`): the lengths and the clock of who stands there, a boost by its speed, its own well in the pull. So a planet deep in the hole's well keeps its moon, and one form serves the bodies, the stars and the step.
- **Of a far body only the tide is left.** What goes round the holes falls with them, so `pullIn` takes away what the body pulls one at the centre with that moves alike; what stands farther out than the body rests in the scene and is carried back by the centre's own fall (`farShare`). Taken at rest at the centre instead, a body 800 r_s off sent a circle of 20 r_s to an eccentricity of 0.08.
- The centre's place comes of the bodies' (`placeCentre`): their common centre of mass goes straight, so no error of a step sets the system adrift.
- Each step of Dormand and Prince's pair is as long as `STEP_ERROR` allows, so a frame's length moves no body; a close pass that asks a frame for more than `STEPS_MOST` leaves the rest of its time to the next (`StarSystem.owed`), and the system falls behind the scene's seconds. A body that weighs nothing shortens no other's steps, but its own tight orbit bounds them as any body's does.
- Two whose surfaces touch become one; a hole takes what reaches its surface of no return; no body is smaller than one that holds itself up may be (`LEAST_BODY`).

Reads: what stands at the centre (`laySystemHoles`, a growing space's push round a lone still hole among it), Gravity, Pull Falloff, Relativity, Frame Drag, Drag Falloff, Far Clock and the list's own Orbit Speed.

Hands on: `layPulls` lays `SystemPulls` as the frame ends, where the middle of the frame has them; `drawAt` reads it for the stars and `fillStepSystem` for the step. `moveStarSystem` carries the holes' centre by the bodies' pull before anything reads where the holes stand, so the step, the lens and the flows see one place.

Changes with it: what a body does to matter is written in `pullIn`, `drawAt` and `systemPush` together (the mirror row `systemPush`), and once more, in the far camera's time, in `systemHolds` for the images' line, which no row holds.

Checked: `scripts/laws/system.mjs`: a body of no mass flies as an orbiting star under each of the stars' laws; the closest approach turns by 6 pi G (M + m) / (c² a (1 − e²)); Lagrange's triangle; the moon's clock against its planet's (the equivalence principle); a far body's tide; frames of any length and back again; a passage; a merger's kick.

## The step counts matter beside the holes' centre

A heavy body sends the holes round, so under the gate `STEP_SYSTEM` (`src/lib/step_system.ts`) the loop in space runs beside the centre: a place from where the centre stands as the frame ends, and **the speed a record keeps is the matter's beside it**. There the holes' laws hold as round holes at rest, and matter in orbit goes with its hole.

- The scene is met at the edges alone: the flight's newborn and a shape's particles are carried in and out (`step_birth.ts`, `step_shape.ts`), light is carried back (`systemSeen`), the world line and the stroke are the scene's, and a change of the centre's velocity no pull gave (a kick, a body taken, a list laid) is taken from the matter's speed whole, but for matter in orbit as a list is laid, which goes with its hole, moved by the centre's leap (`systemLeapt`).
- The push is the row "the bodies of a star system" of the field's laws (`field_laws.ts`), which joins the loop, the images' line (`systemHolds`) and their stepped past. The floor of a hole of a pair that moves or spins, and the sheet, take none of it: each stands in that row with its three facts and its yes. What the frame beside the centre and a newborn's past leave out stands in the header of `step_system.ts`.
- Gravity Reach cuts a body's pull at as many shadow radii of a hole of its mass as it cuts a hole's, whatever its Radius. What no body reaches rests in the scene.
- A body bounds a piece by how much it turns what passes it: one of a five hundredth of the hole's mass bounds matter that passes it 1 r_s off at 0.2 c as if it stood 4.5 r_s off, so a light planet costs its neighbours no pieces.
- **The stepped past reads the bodies once a piece, where one closes, and holds their push over the whole delay where its change moves the image under a quarter of a pixel** (`systemOpens`). Read at both ends of every piece they cost the card as much as the rest of the step.
- A body takes what comes to its surface, as a horizon does (`took`).

Changes with it: a new reading of a record's speed that means the scene's takes `systemSeen`; a new loop of the step states in the row what it leaves out.

Checked: `scripts/laws/system.mjs`, "The field's step moves matter among the bodies as the module does" and "What no body reaches rests in the scene"; `node scripts/lab.mjs system`, on the card: the matter nearest the centre against the same matter flown by the module, round a lone hole, a pair and with no hole, and matter past every reach at rest; the mirror rows `systemPush`, `systemSeen` and `systemWells`.

Gated: with no list the step's text holds none of it, byte for byte; what it costs while on is in `docs/step_cost.md` and `docs/advance_cost.md`.

## Light climbs out of their wells too

A particle's and a star's light climbs out of each body's well beside the holes' (`systemWells`, 1 − r_s / r no nearer than its surface), and their motion takes the centre's velocity on before it shifts (`systemSeen`; `StarDraw.seen` for the stars).

Checked: `scripts/laws/system.mjs`, "A star's light among the bodies climbs out of their wells"; the mirror rows `systemWells` and `systemSeen`.

## The sky is seen bent by their mass

A body turns the light of the sky that passes it as a hole of its mass does (`systemBent`, `src/lib/system_lens.ts`): a star of the hole's mass draws the sky behind it (the stars, the nebula, the Lensed Grid, the title) into the hole's own Einstein ring, 3.3 radii of its shadow out at Black Hole Size 8 on a 16:9 frame. The composite takes the turn once the holes have bent the ray and the layers behind them are read, so the field's matter, the galaxy's layer, the holes and the other bodies are seen past a body straight; the module's header holds that simplification and its yes.

- The turn is a closed form (`bodyBend`): Darwin's first four orders and the photon sphere's logarithm, each order's share by the angle at which the ray sets out. The holes' own lens follows the ray by an elliptic integral, too dear for sixteen bodies a pixel.
- A body stands where its light left it, laid by `layStarSystem` with the image that draws it, and one that was taken bends the sky until its last light has come.
- Gravitational Lensing and Lens Formed are its switch and its share, with no hole too.

Changes with it: a new thing of the sky is read after `SYSTEM_LENS_MAIN` of the composite, one that lies among the layers before it.

Checked: `scripts/laws/system.mjs`, "A body bends the light of the sky as a hole of its mass does", against the ray followed; the mirror row `systemBent`.

Gated: `u_systemLens` holds no body while no system is drawn or the lens is off.
