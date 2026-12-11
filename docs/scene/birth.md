# The field's birth

## What leaves the field is made anew

The flight's matter that leaves the field is made anew at its far end (`rebirth`): past the camera, past the far end going away, and out of its side, farther from the main hole than any place of the column and still going away from it (`stepSpace`). So however long the scene runs, the stream keeps its particles.

- The column is the birth disc's radius about the line of flight, camera to far end. The sphere about the hole through its farthest place holds the whole column, and what passes it going away has left for good: nothing unbound is pulled back, and what is bound left past the far end already.
- What stands at the main hole is the one it is measured from; a second hole and matter in orbit (made anew past Orbit Escape) are not tested.
- Under Expansion the side is not tested: its own law says what has left (`expand`, flight.md, "Space grows between the flight's matter").

Reads:

- `s_holeWorldX`..`s_holeWorldZ`, `s_spawnRadius`, `s_farZ`, from which the step works out the column's farthest place; `s_expansion`, under which it is not tested.

Changes with it:

- `settleSteps` (`particle_simulation.ts`) takes the field's sphere for its crossings ("The field is born as the stream").

Checked:

- `node scripts/lab.mjs step --records` with the hole 1 000 deep: what stands outside the sphere going away is made anew at the far end, what comes back or stands inside moves on; with a shrinking Expansion it is carried in. `node scripts/measure.mjs --born` at Base Speed 5 holds no particle outside the column over minutes.

Gated:

- Not gated: two dot products and a test a particle of the flight (`docs/past_cost.md`, "The past as old as the stream").

## The field is born as the stream

A particle the scene makes (`spawnParticle`) stands where a flight from the far end with no hole would have put it, moving as its fall from there would have it move (`bornSpeed`); before it is first stepped or shown the step carries it through its past (`settle` in `field_feedback.ts`). So the field the camera finds is the stream that has flowed past the holes all along, what a horizon took made anew at the far end.

Its speed:

- A newborn goes up toward the main hole at the speed its fall from the far end gave it, by the step's pull, relativity's term and the turn of space's push (`pullPotential`), and round the hole at the flight's, keeping the flight's angular momentum about it (`bornSpeed`, in `send`). With the flight's own speed it would be bound where its birth was not and orbit the hole for good.
- Toward the hole, never out: matter with so little angular momentum never leaves a periapsis, and the fall's speed outward would fly out of the horizon's reach as nothing of the stream does.
- Where the step does not keep a body's speed whole (Inertia below 1, Expansion), or with no pull, it goes up at the flight's own speed: below Inertia 1 what it was born with fades as Inertia^t whatever the pull, and at Base Speed 0 it goes up at rest.
- With a second hole a newborn goes up along the two holes' pull where it stands, at the speed that leaves it its birth's energy in both (`pairEnergy`, `pairBorn`), and across that pull at the flight's. The energy is a quadratic in the speed's change along the pull, so three energies give it; of the two roots it takes the one that moves it more along the pull, and past its birth energy's turning point it goes up at that point. Round one hole this is the radius: one law.
- Where two holes pull a body its clock is slowed by its speed once: each hole's clock (`ownClock`, `kerrClock`) counts it, and the step divides one out (`stepSpace`).

Its span:

The past is whole, never cut, however long (the operator, 09.12.2026: the whole of it, whatever it costs). `settleSteps` gives it, in steps of the step itself (`SETTLE_SCALE` 60 Hz frames each, the scene's longest), with the frame's numbers but no star torn (`settleStepNumbers`), numbered before the frame's own so their chances are their own.

- Where the flight carries every birth away it is `SETTLE_CROSSINGS` crossings of the field's sphere at the slowest speed anything of the flight moves inside it, as a far camera sees it, and never more than the falls. That holds when the slowest share is unbound where the far end comes nearest the hole with the birth disc's edge's angular momentum: kinetic plus potential energy then never falls below birth's, so nothing inside the sphere is slower than at its edge.
- Round two holes the crossings stand under both holes' potential, where the step keeps that energy: by Newton's pull at Relativity 0, on the still pair's metric at Pull Falloff 2, Relativity 1 and Gravity 1 (companion.md, "The field of two holes"), neither spinning; elsewhere a second hole keeps the falls.
- Below Inertia 1 the step draws a body's speed toward the flight's by Inertia a 60 Hz frame (`inertiaOver`): by its own clock dv/dτ = γ (F / (1 − I) − v), γ = −ln I, so what it was born with fades as Inertia^t and it moves at u = flow + F / (1 − I). That is the slope of s z + U / (1 − I), U the pull's potential: nothing goes round for ever, and one place stands still, on the line through the hole toward the camera, d* out, where the pull's pace meets the flight's.
- There, where one hole pulls a flight toward the camera with no spin, no Expansion and no shape, the span is the fade (`ROUNDING` e-folds of Inertia^t), `SETTLE_CROSSINGS` crossings of the field's sphere at the slowest share as a far camera sees it, and the way along that line from the capture's sphere to the camera at |s − F / (1 − I)|, which d* slows to nothing: a body stands off it by a float's rounding, and `ROUNDING` e-folds of its going off take it away (`dampedCrossings`, `axisTime`). Every first particle is made anew within it on the step's model (`scripts/laws/birth.mjs`, "Below Inertia 1, where one hole pulls a flight toward the camera").
- Below Inertia 1 the falls are the fall Inertia drags (`dampedFall`): the fade and the fall at the pull's pace, (1 − I) ∫ dr / F from the farthest place. With a spin, a second hole, Gravity below 0, a shape, or Expansion where its span does not hold, the card carries them, however long; what that costs the page: `docs/past_cost.md`, "The newborn's past".
- Where space grows or shrinks the span is `EXPANSE_SPANS` spans of the e-folds of Expansion's rate that take a body from a float's rounding (`ROUNDING`), and from the least the field is measured from to its size (`expansionSpan`): Field Depth growing, the middle's sphere shrinking, the far end's depth across the birth disc.
- Under Expansion a body's place from the middle goes as y' = u + H y, so with no pull the place it would stand at, −u / H, holds none nearer than a rounding while space grows and draws all in while it shrinks; the pull and Hubble's drag add places where they balance, which neither draw a body in nor let it go, and `EXPANSE_SPANS` is measured over them. Every Inertia, a pull or a push at any Pull Falloff and none, a second hole where the step keeps the two holes' energy, out to the slider's ends (`expansionHolds`); every first particle is made anew within it on the step's model, and the field it leaves reads as one four times as old (`scripts/laws/birth.mjs`, "Where space grows or shrinks").
- Shrinking with no pull, a body born at rest beside the flight keeps its own speed 0 and stays where the shrinking carries it back as fast as the flight carries it on, on the axis F / |H| before the middle, until a rounding the shrinking grows sends it on.
- Elsewhere the span is `SETTLE_FALLS` falls into the main hole from rest from the field's farthest place within Gravity Reach: Base Speed 0, a flight too slow for the far end or away from the camera, a second hole at Relativity above 0 or spinning, Gravity below 0, matter in a shape, and Expansion round a spin, with Orbital Force or round a second hole off nature's knobs, which the step's model does not carry or which keeps its whole past; none with no pull. Matter in orbit and on the sheet ask a past of their own, and the field's is the longest (orbit.md, "Matter in orbit is born at its age").
- Under Orbital Force the stream's drag holds matter round the hole (step.md, "Orbital Force is the infalling stream's drag"). Where the flight carries every birth away the span is `ORBIT_SWEEPS` times the crossings, at Inertia 1, Pull Falloff 2 and one hole that does not spin, where the step's model measured it (`orbitalSpan`; `scripts/laws/birth.mjs`, "Under Orbital Force"); with no flight the newborn go up in the stream's own state and the card runs no past ("The stream's own state", below); with no flight where that is not placed, `ORBIT_FALLS` falls at Relativity 1, Pull Falloff 2 and Orbital Force 5 or from 40 on; elsewhere the past is the one without Orbital Force, which round a second hole leaves the stream's field (`scripts/laws/birth.mjs`, "round a second hole") and round a spin whose axis is not the swirl's falls short of it (E22).
- The falls grow with Pull Falloff to days and years of the card past 4; the crossings stay short at any Pull Falloff. `scripts/laws/birth.mjs` holds both spans, whole, from Pull Falloff 2 to 12.

The fall carries what falls from rest:

Where every newborn falls from rest toward one hole, the main thread carries it through its falls as it goes up and the card runs none of them (`newborn_fall.ts`, whose header gives the law, the tables and their precision; `fallCarries` says where, `frame.fieldPlaced` counts the steps it carries, `frame.fieldSettle` is then 0).

- Where: Base Speed 0 at any Inertia and Gravity above 0, none in a shape (matter in orbit and on the sheet has its own past, which the card carries after), no Expansion, no second hole, no Orbital Force, a hole that does not spin, a capture outside the radius whose lapse is 0, and the field's births at least 2.5 capture radii from it.
- Its events are the step's, at the end of the step they fall in; its chances are drawn from the particle's number and the scene's seed (`chance`): the same laws, other draws. Past `FALL_EVENTS_MOST` events a newborn the past stays the card's.
- The step's clock is taken where its pieces are halfway (step.md, "A step is a half kick, the move and a half kick"); taken where a piece starts, the falls' ends ran a frame early.
- Past 2^53 steps the count left, a double, no longer falls by a draw's steps: the draws take one step number.
- Below Inertia 1 a newborn goes up at rest and falls from where it stands, dragged: dv/dτ = γ (P − v), P = F / (1 − I) the pull's pace, and at Inertia 0 v = P. Its speed is no closed form of its height, so each node's fall is worked out once by exponential steps exact for a pull that changes steadily over them (`layDamped`, `dampedStep`), and the tables hold its speed beside its time; their precision is in `newborn_fall.ts`'s header.
- A newborn standing within 2.5 capture radii of the hole, below the tables, falls step by step (`dampedRun`).
- The damped tables are laid a slice of work at a time, a node's fall resumed where it stopped (`layFall`).

The stream's own state:

With no flight under Orbital Force every body made anew is born at rest at the far end and falls as the last did, within a few percent of its time, so a field carried from its first births stays in step with itself for thousands of falls. The past whole is the stream's stationary state, and the main thread places each newborn in it as it goes up (`newborn_swirl.ts`, whose header gives the law and its precision; `swirlCarries` says where, `frame.fieldPlaced` is then above 0 and `frame.fieldSettle` 0).

- Where: Base Speed 0 under Orbital Force round one hole that pulls, the swirl's axis the line of flight and a spin's axis too (Spin Tilt 0 or 180, read along it within 1e-12 of its size, as the scene's sines leave it), any Inertia, Relativity, Pull Falloff, Swirl Speed, Far Clock, Frame Drag and Drag Falloff, no Expansion, none in a shape, no gas, the field within Gravity Reach, the birth disc clear of the capture radius (and the capture outside a spin's horizon), and the balance on the swirl's circles nothing nowhere but where every circle holds.
- A body's cycle runs from its birth at the far end to the step a horizon takes it or it leaves in. Where every cycle ends, the stationary state is the renewal's: a body stands in a cycle drawn with weight its length, at an age drawn evenly over it. A birth and an age up to `MARGIN` over the longest cycle of `SWIRL_NODES` far-end births are drawn evenly, and a birth whose cycle ends before its age is drawn again: exact, with no table of cycles.
- On a circle at r a body goes at the share of the stream's speed its drag leaves it, beta s v_c, beta = b rate / (a + b rate), and stays only where v^2 / r = b F with relativity's term, round a spin Kerr's pull with that circle's constants (`balanceAt`). At Relativity 0, Swirl Speed 1 and Inertia 1 (and no spin, or one that turns nothing at Frame Drag 0) every circle holds and the stream sets bodies on them for good: a newborn whose own fall settles on a circle keeps it; any other ends on a circle one of the far end's births settles on, or, where none does, stays in the renewal. On its circle at an angle drawn evenly, as an endless past leaves it.
- Elsewhere a ring holds matter where the balance goes from out to in along the radius (`ringsOf`): below Inertia 1 the drag leaves a body a share of the stream's speed that falls outward, so where the stream outruns the pull near the hole (Swirl Speed above some 1.2) and not far out, a ring draws in what passes near it. At Inertia 1 beta is 1 everywhere, and the balance goes from in to out at most (Swirl Speed above 1 with relativity's term): a ring that flings away what passes near it holds nothing, and every cycle ends.
- Where a ring draws matter in, a newborn whose own fall settles stays on its ring, and any other, made anew until a birth settles, ends on a ring one of the far end's births settles on, by the share of the disc each takes, or, where none does, stays in the renewal. It stands on the ring itself, the radius where its balance is nothing to a double's digits, going round at beta s v_c in the swirl's plane at an angle drawn evenly. The far end's births are laid at a quarter of a piece's share (`NODE_FINE`): whether one settles decides whether the whole field goes to a ring, and a birth near a basin's edge took the other fate at the placing's own pieces.
- Its law is the step's in the hole's meridian plane: distance from the axis, height along it and angular momentum about it move by themselves, so a circle is a point that stays and a piece need not follow a body round. A piece solves the law exactly for a push held, at the push halfway, with the push's change for the speed it ends at (an exponential midpoint of the second order, however hard the stream draws). Round a spin along the axis the same plane holds, Kerr's field turning about that axis: the pull is Kerr's with the body's constants where it stands (`kerrHeld`, `kerrPull`), its clock Kerr's (`kerrClock`), the hole's turn of its place an angle about the axis (`kerrTurn`), and the stream's rate, its push and the piece's time counted in s, Sigma / r^2 of its own time, as the step counts them.
- What it costs the page: `docs/past_cost.md`, "The newborn's past". While a placing runs, `past()` counts a step for each newborn still to place, so the line where the hints stand moves.

How a past runs:

- Only the newborn are carried: the first field, a field that grows or is turned on, a field sent again to a restored context. What the field held stands in both buffers meanwhile, so the shape's and the gas's censuses read it.
- A past runs whole in the frame that finds the newborn (`advance`), or a slice a frame (`scene.settle`): the same steps, numbers and step numbers, so the same field. A slice holds what the card does in a frame or two; the card holds two at most (`paceReady` in `field_feedback.ts`, by fences, no clock). A past begun keeps the numbers of the frame that began it.
- A past goes to the card in draws of many steps by a program of its own (`steps` in `field_step.ts`): the step's text in a loop of `u_steps` steps numbered from `u_tick`, each the step a draw of its own would take, so a record is read and written once a draw (`docs/past_cost.md`, "The past in draws of many steps"). A draw holds `PAST_DRAW_MOST` particle-steps at most, and one step where the step counts the field before moving it (the gas's map, `gasMapped`; a shape's census that may claim, `sendShape`). The frame's own step stays its own text.
- The newborn go up to the card once the last is placed, `SEND_FLOATS_MOST` floats a paced frame, and in one send where the past runs whole (`sendUp`), so no frame's upload waits on the driver (`docs/past_cost.md`, "The newborn's past").
- No first frame waits for the past's program: a past over `PAST_PROGRAM_FROM` particle-steps starts it, as does `prepare`. Until the driver has it the past runs the frame's step a step a draw, to the same bytes (`startPast`, `pastProgramReady`).
- The page carries a past a slice a frame, in frames with no time that show nothing (`renderFrame` in `particle_canvas.tsx`, while `scene.past` is above 0), so it stays live: the scene and the opening wait, the panels answer, and one line where the hints stand says "Settling the field: 62% left, about 8 s" (`field_past.tsx`, pace from `past_pace.ts`), fading out when through; a screen reader hears each quarter and "The field has settled".
- A setting changed during a past reaches the field once it moves on; the field turned off ends the wait, and turned on again is born anew. The first field is born into its own scene before the opening is laid over it (`settleField`).
- A film carries its first field's past the same way before its first step (`carryPast` in `film_render.ts`), reports it (`film.progress()`: `past`, `pastSteps`, `pastWords`; the `space` server and `space.mjs` pass it on; the film mode's stage shows it, `filmPast` in `film_player.tsx`); a field that grows in a film is carried whole in that frame, so every render is the same. A render waits for its programs but the past's.
- A frame that moves the field finds it through its past: what is left runs whole first (`step`), and so before a copy (`save`).
- The photon ring's light is not fed by the past: the field's part fills from the first frame, within a few Afterglows.

Reads:

- `frame.fieldSettle`, which `advance` works out each frame from the step's numbers and the birth's (`spawn`: the disc's radius, Speed Variance), handing its helpers their numbers in a module array (`birth` in `particle_simulation.ts`), so it makes nothing.
- The newborn's records, whose speeds `send` takes from `bornSpeed`, or whole from `placeNewborn` where the fall carries their past (`frame.fieldPlaced`), the fall's tables laid first over their heights (`prepareFall`).
- `readout().past` and `measure().field.past`, the steps still to run, which `node scripts/measure.mjs` waits for and times; `scene.pastSpan()`, the past's steps in all.

Changes with it:

- A new thing a particle is born with goes into `spawnParticle` and `rebirth` both (friction/scene.md, "A law of birth given to the card's rebirth alone").
- `scripts/laws/birth.mjs` holds the stream's own state: each far-end birth's cycle and its steps in each band of distance against the step's model at four times its pieces, the placed field against the stationary field the model's own far-end births make, and where circles hold against itself carried on by the model at its own pieces, which turn with the stream (step.md, "Orbital Force is the infalling stream's drag"): a circle the stream holds stays, and at Orbital Force −1 000 a far-end birth's cycle ends within 1% of the stream's own law's. Round a spin along the line of flight the cycles and the stationary field the same; where a ring draws matter in, a far-end birth the law settles on it stands there on the model within 0.1% of its radius, and the field placed on it stays.
- `scripts/laws/birth.mjs` holds what the main thread hands the card: the newborn sent through a frame of no particles; the crossings and the falls, whole, across Pull Falloff 2 to 12 and the scenes that pick each span; each newborn's energy, angular momentum and direction, with one hole and two; the fall's field against a quadrature of each fall and against the whole past on the step's model (`scripts/laws/step_model.mjs`); a growth's newborn alone, a past in slices, a field turned off under a past, and the draws' size.
- That a draw of many steps writes what as many draws of one do is the card's: `node scripts/lab.mjs step --steps <n>` gives the same records' number as a run without `--steps`.
- `scripts/laws/flight.mjs` reads the flight newborn were made at off their angular momentum, which `bornSpeed` keeps the flight's.

Checked:

- `node scripts/measure.mjs --born --set '<scene>' --settle 60 --frames 1800 --every 60 --from 2` reads the field within 2 r_s steady from its first measure on, at Base Speed 0.5 to 5, at the defaults and in the corner of Black Hole Size 44 and Depth 0; the crossings' field and the falls' agree within the counts' noise there and on the step's model.

Gated:

- Nothing a frame: the steps run only when newborn go up, and the main thread works the span out and gives each newborn its speed without allocating; under Orbital Force with no flight it reads the circles' balance at `RING_SAMPLES` places a frame (`swirlCarries`), with none made. What a past costs the card and the page: `docs/past_cost.md`, "The past as old as the stream" and "The past in draws of many steps".
