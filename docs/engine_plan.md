# The engine's plan

What the scene owes as an engine: what lets a new body, a second camera, a film's moment or a new metric join it in one
place. It came of an audit of the code against the practice of game engines, whose first findings stand already: the
bodies as a list (`docs/scene/star_system.md`), the field's laws as a table (`src/lib/field_laws.ts`) and the errors a
frame or a film showed, mended.

The operator alone adds a piece. What a task meets on its way goes where CLAUDE.md sends a finding.

## Order

| Piece | After | What it gives |
|---|---|---|
| 2.1 Bodies lie in two layers by their distance | | A supernova, a neighbour's gas, the near Sun, the Earth, a galaxy and a cluster in one frame |
| 2.2 A neutron star is a row of the list | 2.1 | A neutron star beside a hole, and two of them |
| 2.3 A planet is a row of the list | 2.2 | A mapped planet beside its star and lit by it |
| 2.4 The neighbour is a row of the list | 2.2 | Its mass pulls the field, the stars and its own gas |
| 2.5 The near Sun is a row of the list | 2.2 | Its face and its corona on any star of the list |
| 2.6 The real Earth is a row of the list | 2.3, 2.5 | The Moon and the Sun past the Earth's edge in one frame |
| 3.1 The step keeps the matter, a second program draws it | | Matter that knows no camera |
| 3.2 A render stops and goes on | 3.1 | A render that breaks off loses nothing |
| 3.3 One shot over several pods | 3.2 | A film without cuts shares its frames among pods |
| 3.4 A second camera | 3.1 | Two views of one matter in one frame |
| 4.1 A key hangs on an event | | "Half a second after the merger" in place of a second found by hand |
| 5.1 The hole's mass in suns | 2.5 | Kilometres and seconds for every body |
| 6.1 What two stacked bends leave out, in numbers | | What 6.2 is decided by |
| 6.2 A pair's rays on a grid | 6.1 | Two close shadows bend each other as in nature |
| 6.3 The camera's own speed | | What a camera in motion sees: aberration and its Doppler shift |

4.1 and 6.1 run beside all of 2. 3.1 starts from the program of the newborn's past, which draws nothing already
(`STEP_SEEN` of `step_gates.ts`).

## Taking a piece

A piece is one task for one agent in a worktree of its own.

1. Take the first piece whose After has landed and whose files no worktree is changing (`git worktree list`, then
   `git diff --stat master...<branch>`).
2. Confirm its **Now** at HEAD by the symbols it names. A number marked *by hand* was worked out from the formulas of
   the code and never seen: draw the still, or read the number, that shows it before anything changes. A fault that does
   not show leaves the piece, the reason in the commit.
3. Write its law first and see it fail. A law runs the shader's own text in Node (`scripts/mirrors/glsl_js.mjs`); what
   the step's loops hand over in a struct (`Stepped`) is held on the card (`lab.mjs step`, `lab.mjs system`); how pieces
   of a drawing meet is a still. No other harness is needed.
4. What a **Way** marks *to prove* is tried first, on a branch thrown away after: where it fails, the piece comes back
   with what was found, before the rest is built.
5. **Done when** is the bar, beside the checks CLAUDE.md gives the change's kind.
6. The commit that lands it deletes its section and its row, and writes the law it settled into that part's file of
   `docs/scene/`. The last piece's commit deletes this file and the line of `docs/physics_plan.md` that names it.

## 2. Every body is a row of the list

A planet, a neutron star, the neighbour, the near Sun and the Earth from a spacecraft each hold their place and mass in
settings of their own, are drawn on a path of their own and shut each other out. The neighbour gives way to a supernova,
the Sun to both and the Earth to all three (`prepareSupernova`, `prepareDonor`, `prepareSun`, `prepareEarth`); any of
the four drops the planet, the traced disc and a moving pair's echo (`compositeVariant`, `NO_PLANET`). The star and the
planet are drawn over a nearer second hole. The list moves sixteen bodies, lets them pull and lays them by depth, so
each becomes a row of it.

Decided: a row says a body's place and mass, and the settings that said them go in the same piece; the settings of its
look stay the scene's, one look of a kind. How the panel leads from such a body to its row is settled in 2.2, by
`docs/ux.md`.

### 2.1 Bodies lie in two layers by their distance

- **Now.** One array of two layers, beyond the centre and before it (`showLayers`), holds one of a supernova, a
  neighbour, a Sun and the Earth, whose picture is painted a strip a frame and laid once it stands. A galaxy and a
  cluster share another (`body_layer.ts`), always behind the holes, the cluster over the galaxy whichever is nearer.
  With no hole nothing is laid in front (`layLensFronts`), so a particle before the Sun or a fireball vanishes behind it
  (seen on stills); the Earth alone hides matter by its ball (`step_earth.ts`). A body of the list that goes behind the
  Earth is laid over it, since with no hole nothing counts as behind (`behind` in `system_light.ts`; seen on a still).
  The matter front bends the sky at a circle of the shell's radius, inside the edge the near camera sees by 4 % at a
  quarter of the short side and 21 % at a half (`BLAST_FRONT_MAIN`); the star itself is seen by the near camera. Each
  pass has a `draw` of its own shape and waits for its programs in lines of its own in `particle_renderer.ts`.
- **Target.** What is drawn by a pass of its own answers one shape: its programs, whether they stand, its place, its draw
  into a target, its end. A frame asks each body that shows, farthest first, to lay what of it stands beyond the centre
  into the one layer and what stands before it into the other, over what they hold. So any number stand in one frame, and
  the composite reads two layers, as it does now. The renderer walks a list and names no body.
- **Way.** The layers are the supernova's, their blend premultiplied. No frame waits for a picture that is not there: a body
  whose programs, maps or first picture are on their way is left out of it and told as such. What stands at the centre in
  one place (the Earth, the near Sun, a blast) is parted by 2.3, 2.5 and 2.6, not here; the balls among them hide matter by
  the Earth's law. A simplification to be asked with its three facts:
  gas is parted at one plane through each body's middle, where one march through all of it is nature's.
- **Done when.** A still with a supernova, a neighbour and its disc, and a galaxy laid before them and behind them
  (Away) shows each before what stands behind it, from four sides, the field's particles among them and with no hole
  too; so it does with the near Sun, and with a cluster, in the supernova's place. A particle before the Sun and a
  fireball shows and one behind them does not; a moon of the list goes behind the Earth and comes before it. A new pass
  joins by its file and its row. The defaults' composite costs what it did (`bench.mjs passes`), and so does each pass
  alone.

### 2.2 A neutron star is a row of the list

- **Now.** `layStead` (`hole_stead.ts`) lays it in the main hole's place alone; its face is a variant of the composite
  (`NEUTRON_STAR`, `star_surface.ts`).
- **Target.** Two fields join `SYSTEM_FIELDS`. Where a body stands: on its orbit, or in the main or the second hole's stead,
  whose whole metric it then carries with its surface in the horizon's place. And what its face is: a star or a world as
  now, or a neutron star, drawn by the list's own pass.
- **Way.** To prove: the star's face on the list's lattice, bent by its hole's table, against the composite's, at the
  defaults and from close by. Its beams are gas to 2.1, its loops lines. What the interface
  calls the thing at the centre (`stead_words.ts`) and the handle on its axis go into the list with it, from here on for
  every kind.
- **Done when.** A neutron star beside a hole, and two neutron stars: each pulls, bends light, takes matter at its surface
  and is hidden by what stands before it (`lab.mjs system`, stills from four sides). The laws of its face hold unchanged.
  The composite has no variant of it, and `neutronSurface` is the row's Radius.

### 2.3 A planet is a row of the list

- **Now.** It stands in the main hole's place and needs a hole there, under a sun of its own (Sun Across, Sun Up). In a
  frame with gas layers it is left out of the picture and still pulls and takes matter, which the comment of
  `compositeVariantSource` denies. Its face shows half of the world from any distance (`composite_planet.ts`).
  There are two Earths: this one, a map on any planet, and the one from a spacecraft (`earth_pass.ts`), which has the
  perspective, the sea and the clouds in the round and takes a context of its own, all sixteen maps of a shader and 0.5 to
  1.3 GB of the card.
- **Target.** A row may wear a planet's map, its turn and its air. Decided: the plain map is any row's, the real globe
  the one row's the camera is nearest (2.6). A planet's name and the handle on its axis are its row's. The list's stars
  light it, the sun of its own only where the list holds none. It stands anywhere, with a hole or without, and shows as
  much of the world as is seen from there.
- **Done when.** A mapped planet before its star, behind it and in its moon's shadow, on stills. The composite reads no
  planet's map, `NO_PLANET` is gone, and no variant leaves out a body, the traced disc or an echo; to prove: that the
  samplers the star and the planet give back are enough for the layers beside a traced disc and a moving pair's echo.

### 2.4 The neighbour is a row of the list

- **Now.** Its mass shapes its drop and its gas's path (`donor.ts`) and pulls neither the field, the orbiting stars nor
  light, over the whole of Mass, to 20 times the fed body's. Its place is an angle round the spin's axis.
- **Target.** A row may be drawn out into a drop by the body it goes round, and feed it: the stream leaves its tip, the disc
  lies round the fed body. It pulls and bends light as every row does.
- **Done when.** The field falls toward it as the module says (`lab.mjs system`), and an orbiting star is turned by it. Its
  drop and its stream meet at the tip from Mass 0.02 to 20. `donorApart`, `donorMass` and `donorTurn` are gone.

### 2.5 The near Sun is a row of the list

- **Now.** A star seen near is a picture so many percent of the short side across, at the pair's centre, on days of its own.
- **Target.** A star of the list may wear it: its size is the row's Radius, and its corona and loops lie in 2.1's layers.
- **Done when.** One take goes from a star of the list as a point to its granules. A planet crosses its face, and a moon
  that covers it shows the corona. `sunSize` is gone.

### 2.6 The real Earth is a row of the list

- **Now.** It stands in the main hole's stead, its radius the unit of every length (`layStead`), its mass on a clock of
  its own (Earth's Time), its camera the scene's (`carryCamera`), under a sun told by two angles. A Moon goes round it
  as a body of the list; the Sun of its sky is no body.
- **Target.** A row may be the real Earth: where it stands, its radius and its mass are the row's, and the globe is
  painted for the one the camera is nearest. The list's star lights it, its angles only where the list holds none. The
  spacecraft's flight is a camera that goes round a row.
- **Way.** To prove: that the painter, a context of its own with one place's maps, serves a row that moves and a sun
  that is a body, a picture a second old laid from the camera's place now as today.
- **Done when.** One take from low over the Earth holds the Moon and the near Sun (2.5) past its edge: each goes behind
  the edge and comes out, the Sun's light on the ground goes with it, and the Moon's shadow crosses the ground. The five
  presets of the Earth draw what they drew.

## 3. The matter apart from its picture

### 3.1 The step keeps the matter, a second program draws it

- **Now.** A particle's record holds 35 numbers (`step_record.ts`): 11 say what it does, the others are one camera's picture
  of it, solved in the same program. So a second view, a film cut in parts and a seek all pay for pictures nobody sees.
- **Target.** One program moves, takes and bears the matter and knows no camera. A second reads it before and after a step
  and writes one camera's strokes, second images and light in the ring. What a body hides from the camera and the Earth's
  shadow (`step_earth.ts`) are the second's; what a body pulls and takes stays the first's.
- **Way.** What the loops hand the drawing is `Stepped`. To prove, by the card: whether the first program should keep the
  pull and its rate at the frame's end for the images' world line, or the second take them anew, since the record read and
  written sets the step's cost (`docs/step_cost.md`). A pass over the records costs some 0.1 ms at 200 000 particles on the
  RTX 3070 (`docs/render_adding.md`).
- **Done when.** The strokes are the one program's to the card's rounding, in every scene a loop runs in, `step_pair.mjs`
  reading the two programs as one. The first program's text names no camera. The defaults at 200 000 cost at most 0.15 ms
  more; past that the piece comes back with the numbers before it lands.

### 3.2 A render stops and goes on

- **Now.** A copy of the scene lives in its renderer's memory and fits that one alone (`SceneCopy` in `scene.ts`); a render
  that breaks off starts again from its first frame.
- **Target.** The matter and the main thread's numbers (`state_copy.ts`) go to a file and come back in another browser; the
  trails are laid again by drawing the seconds they last.
- **Done when.** A render killed half way and resumed gives, byte for byte, the frames of one never stopped, on one card.

### 3.3 One shot over several pods

- **Now.** `scripts/pod_film.mjs` parts a reel at its plain cuts, so a film without them takes one card.
- **Target.** One pod steps the matter alone through the film and leaves a copy where each part begins; each pod draws its
  part from its copy.
- **Way.** The pods of one film have one model of card and one driver: another rounds a sine otherwise, and the seam would
  show it. The join copies the streams, so the light's levels at a seam are read too.
- **Done when.** Two parts from two pods are the whole render's frames, byte for byte. The seconds one and three pods take
  over a minute's film without cuts stand in the commit.

### 3.4 A second camera

- **Now.** The trails, the front layers and the composite's numbers are the renderer's own, one of each. So are the Earth's
  pictures, painted for one camera over many frames (`earth_pass.ts`).
- **Target.** They belong to a view, the Earth's pictures too, with one painter taking the views in turn, and a film may
  show two views of one matter in one frame: an inset, a side view beside the front one.
- **Done when.** A film shows a pair from above in an inset over its main view. What a second view costs is measured,
  and one view costs what it did.

## 4. A film hears what happens in the scene

### 4.1 A key hangs on an event

- **Now.** A track is a function of the film's seconds, and a film reads one number of the scene (`SCENE_READINGS`). The
  second of a merger, a tear or a passage is found by trial, and a law that changes leaves it stale.
- **Target.** A key's second may be `{ "event": "merger", "after": 0.5 }`, in a script `at('merger', 0.5)`. The events: a
  pair's merger, a star torn, a body taken, the closest two bodies come, an eclipse's start and end. `space.mjs check`
  prints the second of each. A film that names one that never comes is refused, told how near it came.
- **Way.** Events belong to what the main thread moves, the pair, the orbiting stars and the star system, which run
  without a card (`scripts/laws/stand_in.mjs`). They are run alone once before the first frame, to the last event named:
  a key after an event cannot move it, so one pass forward settles them all, and every reader of tracks ahead of time
  (`film_programs.ts`) finds plain seconds.
- **Done when.** `films/flyby/flyby.js` hangs its next shot on the star's tear. A change of Inspiral moves a key hung on the
  merger, by a law. The pass over a minute of film takes under two seconds on the main thread.

## 5. Real sizes

### 5.1 The hole's mass in suns

- **Now.** Lengths are the hole's radii and masses its own. Kilometres stand in the pulsar's light cylinder
  (`PULSAR_RS_KM`), a film's globe and Frame Size, each apart; the galaxy and the near Sun have paces of their own.
  The Earth has its own kilometres and seconds (`EARTH_KM`, Earth's Time), under a light slower than nature's
  (`LIGHT_LEAST`).
- **Target.** One setting, the hole's mass in suns, gives the kilometres of a Schwarzschild radius and the seconds light
  takes over it. `measure()`, `describe`, a film's captions and the list's fields say both measures. Where nature fixes
  a ratio at that mass (a Sun-like star's radius, where it is torn), it is that slider's `real` mark.
- **Way.** One function of `units.ts` holds the two numbers and nothing else multiplies suns. It moves no matter. The
  hole's mass is no measure of the Earth, whose kilometres come of its own radius: where it stands, that function is
  handed them.
- **Done when.** Laws: one sun gives 2.953 km and 9.85 microseconds, and by the two numbers a circle one astronomical
  unit out takes a year. A scene draws the same bytes at two masses.

## 6. One law of light for two holes and a camera in motion

### 6.1 What two stacked bends leave out, in numbers

- **Now.** Round a pair the composite bends a ray of the sky by one hole and then by the other (`LENS_MAIN`) and lays each
  hole's near space by a parabola of the other's own ray ([pair_sight.md](scene/pair_sight.md)); what the two together leave
  out is measured nowhere.
- **Target.** A table by Distance, by the holes' sizes and by the side they are seen from: how many pixels the sky and
  the two shadows' edges stand off light followed through the pair's metric (`pairMetric`). It is worked out in Node and
  moves no picture.
- **Done when.** The table stands in `docs/scene/companion.md` with the simplification's three facts, and says whether
  6.2 is worth its frame time at the distances the presets and films use.

### 6.2 A pair's rays on a grid

- **Target.** Round a pair the camera's rays are followed through the pair's metric on a coarse grid and where they
  part, once a frame, and all that is read along a bent ray (the sky, the layers, the farther shadow) takes them.
- **Way.** The echo round a moving pair does it already (`drawEchoGrid`, `docs/scene/echo_moving.md`). There the composite
  costs 3.5 ms, and 6 where the holes spin, against 0.3 to 0.36 at the defaults on the RTX 3070. Decided: it runs in scenes
  with a second hole alone, and is built only if 6.1 says so.
- **Done when.** The sky and both shadows stand within a pixel of the rays followed one by one, at the closest Distance
  and at the default. A frame's cost stands in `docs/composite_cost.md`.

### 6.3 The camera's own speed

- **Now.** Everything is seen as by a camera at rest. Auto Orbit at 18 degrees a second moves it at 0.23 of light's speed at
  the defaults, and the slider's end at 2.3 (by hand).
- **Target.** Directions crowd ahead of the camera and light shifts by its motion, by a knob that is a share of its own
  speed, 1 the real thing and never past light's. A spacecraft's flight counts by its true share, 0.0026 % of light's at
  the station's height: the scene's slower light would make it up to 1 %, and matter would shift against the Earth by up
  to 10 px at 1080p (by hand). Decided: 0 by default, since a film's camera move is a way of looking and no flight, and
  1 in the Nature preset.
- **Way.** Every direction laid on the picture passes one law (`pictureLine`, `onPicture` in `behind_glsl.ts`); the
  motion is taken there, once, for the sky, the particles, the holes and the bodies.
- **Done when.** At 0.5 of light's speed the sky ahead crowds as aberration says and brightens as Beaming does, and a
  particle, a hole's edge and a star at one place of the sky stay together.

## Not in this plan

- **One step of 1/60 s at any frame rate.** Films are made at 60 and 30 frames a second, where the step is one already.
  A film at 24 or 25 brings it back, cheap after 3.1.
- **A world measured apart from the frame.** A frame of 16:9 and one of 9:16 see the hole from one distance; a square
  one stands nearer.
- **The renderer cut for its own sake, settings as a tree, versions of the film format.** No film and no law waits for
  them, and the bodies leave the renderer in 2.
- **How long shaders compile.** Another task has it.
- **A charged hole, a wormhole, any other metric.** After 6.2, which makes a ray one question: where it comes out, what
  it met, when, and how shifted.
- **What `docs/physics_plan.md` leaves as it is**, with its reasons: the particles' own pull, the gas's magnetic field,
  jets.
