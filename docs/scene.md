# The scene's subsystems

The laws each part of the scene keeps, beyond the invariants of `CLAUDE.md` ("Render performance"). Before a change, read the file of the part it touches (the table). A new thing drawn round the holes, on the sheet or in the space round them goes into the file of the part it joins; a law a change settles replaces the text it replaces, where it stands.

A heading is one law, said once as what the code keeps and why, not how it got there:

- The law in a sentence, then what it holds, an item to a subject.
- `Reads:` what the law is handed, and by whom.
- `Changes with it:` what a change to it changes elsewhere, and where a new thing of its kind goes. A law written twice names the mirror row that holds the two.
- `Checked:` the law of `scripts/laws/` or the command that holds it, and against what (a paper, a direct integration); numbers only where no script holds them.
- `Gated:` what it costs while off.

A list only where there is something to hold; no line over 1 000 characters and no file over 40 KB, which `pnpm lint` holds (`scripts/doc_sizes.mjs`), and a paragraph is 600 characters at most: those longer are counted, and a change adds none (`scripts/doc_rot.mjs`).

| The part | Its file | Its laws |
|---|---|---|
| the step's text and its parts, Gravity and Relativity's law, the step in space and the camera's poses (`stepSpace`) | [scene/step.md](scene/step.md) | The step's text lies in parts; One law of gravity for the field and the stars; One step in space; The camera |
| how a particle moves within a frame: the kick, the pieces, Inertia's drag, Orbital Force, Kerr's geodesic, a horizon met in a move | [scene/step_motion.md](scene/step_motion.md) | A step is a half kick, the move and a half kick |
| the flight: a particle's own speed and its changes | [scene/flight.md](scene/flight.md) | The flight is a particle's own speed; A change of the flight pushes everything at once; A blast's front sweeps the field; The flight runs either way; Space grows between the flight's matter |
| a particle's light; what the composite adds | [scene/light.md](scene/light.md) | One shift of light; A particle's light adds; A trail without the camera's motion is drawn anew; What the composite draws adds in light |
| matter in orbit and its gas | [scene/orbit.md](scene/orbit.md) | Matter in orbit is a gas, whose collisions are its viscosity; Matter in orbit is lit as a disc's gas; Matter in orbit is born at its age; A disc's gas is what its hole holds |
| the field born and made anew | [scene/birth.md](scene/birth.md) | What leaves the field is made anew; The field is born as the stream; Each draw of chance is a stream of its own |
| the scene's places and sky; the photographed sky and the telescope's star; the nebula; the cosmic web; the primordial plasma | [scene/sky.md](scene/sky.md) | The scene's places and sky; The photographed sky; The telescope's star; The nebula; The cosmic web; The primordial plasma |
| a spiral galaxy: its arms, gas, dust, stars, its middle's light and a flash's front | [scene/galaxy.md](scene/galaxy.md) | Its passes hand the composite one layer; Its arms are a wave the matter passes through; The heights are nature's, the steps follow them; Its gas is read at the pixel; Its middle lights the dust, and dust stands between |
| a star cluster: its stars by age and brightness, their places, its dust; the layer a body hands the composite | [scene/star_cluster.md](scene/star_cluster.md) | A star is its rank by brightness; Its light is the camera's exposure; Its layer is the bodies'; Its dust is lit by its brightest stars |
| the zoom and pan | [scene/zoom.md](scene/zoom.md) | The zoom |
| what stands in front of the holes (the front layers) | [scene/front.md](scene/front.md) | Sides; The band; The image; One draw for both layers; The composite |
| the lens (Ray Traced, Kerr, Horizon Grid); the white hole | [scene/lens.md](scene/lens.md) | The lens; The White Hole |
| the exploding star (Exploding Star): giant, fireball, knots, shock, remnant, an old shock's threads, pulsar's wind; the shell of dust a flash lights (Dust Volume) | [scene/supernova.md](scene/supernova.md) | The Blast Clock alone tells what is drawn; The blast follows published solutions, in closed form; The blast lies in two layers, past its middle and before it; An old shock is ribbons, and a net of cooled gas behind them; The flash crosses a shell of dust as a ring; The dust is a stirred scalar, laid once |
| a neighbour star that feeds the body here: the star, its stream, its disc, the gas on the poles (Neighbour Star) | [scene/neighbour_star.md](scene/neighbour_star.md) | The pair's shape is Roche's; The disc, the stream's width and the gas on the lines are laid; The pass bends its own rays; One pair of layers |
| the blast's echo (Dust Depth, Light Crossing, the dust's sheet) | [scene/echo.md](scene/echo.md) | A blast lights its dust when its light gets there |
| the echo round a lone hole: still, spinning, a planet, the camera that moves with the growth | [scene/echo_hole.md](scene/echo_hole.md) | Round a lone hole the ray is followed to the sheet |
| the echo round a still pair, its table of the blast's light | [scene/echo_pair.md](scene/echo_pair.md) | Round a still pair light keeps the field of two still holes |
| the echo round a pair that moves or spins: light's pull, the camera's rays on a grid, the camera's clock | [scene/echo_moving.md](scene/echo_moving.md) | Round a pair that moves or spins light keeps the pair's whole metric |
| the pair's clock the echo lays its holes by (orbit, merger, precession) | [scene/echo_clock.md](scene/echo_clock.md) | The holes stand where the pair's clock puts them at the light's own time |
| the moving pair's sheet table: its frame, front, search and shots | [scene/echo_sheet.md](scene/echo_sheet.md) | The blast's light round such a pair is a table over the dust's sheet |
| the echo far from a turning pair (the retarded moment) | [scene/echo_retarded.md](scene/echo_retarded.md) | Far from a turning pair the light hears each hole from its retarded moment |
| the echo where a hole outruns the blast's light (F26) | [scene/echo_outrun.md](scene/echo_outrun.md) | Where a hole outruns the blast's light |
| the camera that goes down into the hole (Descent) | [scene/falling_camera.md](scene/falling_camera.md) | Its rays, dark and light; Round a hole that spins; What it leaves out |
| the camera that moves with the growth | [scene/comoving_camera.md](scene/comoving_camera.md) | Its rays, sky and shadow; It sees a place carried with the growth where the place stood when its light left |
| a planet in the hole's stead | [scene/planet.md](scene/planet.md) | A planet in the hole's stead; Its own mass, the hole's unit; It stands in the scene; Its map is handed over |
| a star seen near: the Sun in white light, in the far ultraviolet, eclipsed; a giant | [scene/sun.md](scene/sun.md) | One magnetic field carries it all; The face is a closed form of the place on the star; The far ultraviolet and an eclipse draw the gas on the field's lines; It is handed to the composite as a supernova's layers are; Its turn counts from its last aiming |
| a neutron star in the hole's stead | [scene/neutron_star.md](scene/neutron_star.md) | A neutron star in the hole's stead; Its surface lies inside the rim seen, and takes what reaches it; Its face is bent by its own gravity; Its surface is as hot as its field lets heat out; Its light is a black body's, reddened by the climb and shifted by its turn; It turns about its spin's axis; Its dipole's loops; Its two radio beams; Its face is all of it that is drawn |
| the space grid (Lensed Grid, Sheet, Lattice, Light Front) | [scene/space_grid.md](scene/space_grid.md) | The Lensed Grid; The Sheet; Light Front; The flash's photons; Light stands on the sheet where matter does; The well of space is Flamm's surface, as deep as nature has it; The sheet round a spinning hole is Kerr's equator; The Lattice |
| Sheet Marks | [scene/sheet_marks.md](scene/sheet_marks.md) | Sheet Marks: the path of light, the spin's axis, the drag's rings, the field's lines; One medium for light; Traced when its inputs change, never per frame; In the sheet's frame; The drag's rate is the field's law; The field's lines are a star's |
| particles on the sheet | [scene/sheet_matter.md](scene/sheet_matter.md) | Particles on the sheet; One law with matter in orbit; Drawn in the sheet's own measure; Its stroke lies on the surface whole; The flows on the sheet; One GLSL text for the sheet |
| the flows; the traced disc | [scene/flows.md](scene/flows.md) | The flows; The traced disc |
| a shape the field gathers into | [scene/shape.md](scene/shape.md) | A shape the field gathers into; Its places are handed over; It claims what the viewer sees near it, as it comes to hold it; Its rank is its spot's, counted; It falls in as toward a hole, and the spring settles it; Laid on the screen at its depth; Let go where it stands |
| a second black hole | [scene/companion.md](scene/companion.md) | A second black hole; The field of two holes; Its ring is the ray's from where it stands |
| its merger and waves | [scene/waves.md](scene/waves.md) | The merger; The spiral wave; Every gravitational wave |
| a struck hole's ringing (Ringdown Clock, Wobble Size, Pitch and Length) | [scene/ringing.md](scene/ringing.md) | A struck hole rings in its tones |
| the bodies of a star system (Star System): stars, planets and moons as a list, their motion, what they do to the field, the orbiting stars and the light of the sky behind them | [scene/star_system.md](scene/star_system.md) | One text says the list, and one table its fields; The bodies move by one law with the orbiting stars; The step counts matter beside the holes' centre; Light climbs out of their wells too; The sky is seen bent by their mass |
| a star system's bodies as they are drawn: stars, worlds, eclipses (Star System) | [scene/system_light.md](scene/system_light.md) | A body is a ball, each point of it drawn where the rays show it; A body is drawn where its light left it; A star's face is a black body seen to an optical depth of one; A world shows the light of the system's stars alone; One shift, by the body's own clock; The field and the lines are laid under the bodies' depth |
| the orbiting stars | [scene/orbiting_stars.md](scene/orbiting_stars.md) | Orbiting stars; A star's steps are as long as their error allows; One pull for either hole, the field's; The spin; The second hole; Round a pair, the pair's own metric; Far Clock; Capture is at the horizon's sphere |
| the finish (the bloom, the grade, a photograph's detector and filters), Render Scale and Antialiasing | [scene/finish.md](scene/finish.md) | The finish: the bloom and the grade; The finish works in light; A photograph's detector and filters; The bloom; The grade works on the light before the knee; The frame is cut to 8 bits once; The picture is put on the screen |
