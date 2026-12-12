# The flight

## The flight is a particle's own speed

The flight is each particle's own speed, Base Speed times its speed share toward the camera, per 60 Hz frame of its own clock as every speed the step keeps (`flow` in `stepSpace`): a particle is born with it (`rebirth`; `spawnParticle` for the first births), and its angular momentum, relativity's term, its clock (`ownClock`) and its Doppler shift read it.

- Base Speed is u in c, the same flight in a frame of any shape and depth: `advance` hands the step it times the world's light in scene units a 60 Hz frame at the hole's depth (`lightAtDepth`). So do Scale Flight, the wheel's step and Flight Tint's From and Full. The first field is made by the first frame, which has the frame's size, not by `createScene`.
- At Inertia 1, the default, a particle keeps what it was born with, what the holes give it and every change of the flight's push, so the holes bend and take the flight as anything that moves. At the default Base Speed most of the field is born bound and falls in; the fast third streams past the hole to the camera (birth.md, "The field is born as the stream").
- Below 1 Inertia draws a speed toward the flight's: what it moves beside the flight keeps the share Inertia a 60 Hz frame (`inertiaOver`), at 0 the flight and the push alone, and a field goes on into Inertia 1 with no jump.
- A speed is u, the particle's clock's, with no limit. Away from every hole that clock is slowed by the speed alone, sqrt(1 + u^2) times, as `ownClock` slows it within a reach, so at Far Clock 1 nothing outruns light seen from afar; at Far Clock 0 the particle's clock is the camera's.
- What its speed carries out of the field is made anew after the loop's pieces unless a horizon took it (birth.md, "What leaves the field is made anew").
- A shape catches a particle at its record's speed, the flight's with it, and what it lets go keeps its spring's speed.

Reads:

- `s_speed`, the flight `advance` works out ("The flight runs either way"), and the speed share, `place.w`; the main thread's births take the flight last worked out, a field made anew the flight its settings give with no pace of the frame (`restingFlight`).

Checked:

- `node scripts/lab.mjs step --records` on the card: a particle at half light's speed writes the Doppler doublings of u = 1/sqrt(3) c and moves 0.5 c a frame, one at 9 c moves 9 / sqrt(82) c, and the horizon takes what flies at it within frames. `node scripts/measure.mjs` reads the fastest near the hole at a plunging orbit's 1.6 to 2.5 c.
- Base Speed in records and commands before 09.12.2026 (D1) is in scene units a 60 Hz frame, 33.75 to c at 16:9 and the default depth; a record's `speed` in `lab.mjs step --set` is still the step's own number.

Gated:

- Not gated: a vec3 more a kick, one inverse square root a round while Far Clock is above 0 (`docs/step_cost.md`, "The flight is a particle's own speed").

## A change of the flight pushes everything at once

The flight is the motion of the frame the camera and holes share through the matter, so a change of it (Base Speed, Flight Direction, Scale Flight, the wheel, a blast's boost) is that frame speeding up or slowing: everything moving in it and not held to it feels the same push in the step of the change (`flightKick`), the operator's reading of 09.12.2026.

- Speeds add as relativity adds them, at any Gravity: a speed by the body's clock is boosted along the line of flight by the change of the flight's rapidity, its speed across the line kept, so matter at rest in the flight stays at rest in it. Each sinh of a rapidity difference is a product over a sum (`sinhApart`), so a body at rest in a near-light flight that stops comes to rest, not to a difference of two gamma^2-sized numbers.
- A slow change is small pushes what a hole holds rides out; a sudden one is a kick, and matter in orbit kicked past its escape speed leaves.
- Who feels it: in the step the flight's matter, matter born in orbit, a torn star's debris and a field line's matter (each keeps its speed until a law takes it); matter on the sheet, the push's part in its plane (`flightPush`); the orbiting stars, on the main thread in their own speed of light (`kickOrbiters`). Below Inertia 1 the push is in the kept speed and Inertia draws it toward the new flight.
- Who does not: the holes, the pair's two among them, which are the frame (a push alike for both leaves their orbit); what a shape holds, its spring holding it in the camera's frame; and the flows, which do not fly.
- Matter on the sheet lives in the main hole's equator in two coordinates; the push stands along the scene's z, and each of the equator's directions (`u_equator`) takes it times its own z. With no spin, or Swirl Follows Spin 0, the equator faces the flight and takes none.
- A speed share is the particle's own: born at k times the flight, it keeps k - 1 of the flight it was born at beside the frame's, so after a change the field differs from one born at the new flight until it is made anew.
- Each particle is pushed from the flight it last flew at: the field feedback keeps the records' last flight (`flown`) and the newborn's since (`newbornFrom`, `newbornFlight`), hands both to the frame's step (`flightStepNumbers`), keeps them in a film's copy, and a change in a frame that does not step waits for the next step.
- Newborn are made at the frame's flight and carried through their past at it, pushing nothing; a field made anew is made at `restingFlight`.

Two simplifications, each taken on 09.12.2026 under the operator's standing word, with what it leaves out, where it stops holding and nature's cost in the comment over its code:

- `flightKick` (`step_laws.ts`) moves speeds, not places: relativity of simultaneity is left out, which grows toward light's speed and with depth (F4 of `docs/physics_plan.md` brings the true picture of a fast flight).
- `flightPush` (`step_sheet.ts`) takes only the push's part in the sheet's plane: nature tilts each orbit out of it and warps the disc, the whole push with no spin.

Reads:

- `s_speed`, `s_flightBefore`, `s_newbornFrom`, `s_newbornFlight`, which the field feedback writes for the frame's step and leaves at the flight for the newborn's past (`fillStepNumbers`); for the stars, the flight and `world.light`.
- For matter on the sheet, `u_equator`: the equator's two directions and its well's down, which `advance` lays from the swirl's axis (`placeSheet`) and the feedback sends while Particles on Sheet is on.

Changes with it:

- The law is written twice, for the step (`flightKick` in `step_laws.ts`) and the stars (`flightKick` in `base_speed.ts`), held by the mirror `flightKick`. The step works the sheet's push out once for both loops (`flightPush`, which `main` calls), so the compiler writes `flightKick` once.
- `scripts/laws/flight.mjs` holds the twin against the boost by rapidities, the sheet's push cut out of the step's text against that boost less its cross part, and what the main thread hands the step: the flight before at a change, a growth's newborn apart, nothing in their past, a frame with no time, a copy, a field made anew, the stars.
- A new kind of matter that keeps a speed in space takes the push where its loop reads its speed; one that stands in the frame does not. The field and the stars add the push in the world's speed of light: one flight is one rapidity for both.

Checked:

- `pnpm test` (`scripts/laws/flight.mjs`, the mirror `flightKick`); `node scripts/lab.mjs step --before <speed>` shows the step of a change on the card, and `node scripts/measure.mjs --then '<settings>'` the field's mean flight (`measure().field.flight`) jumping by the push.

Gated:

- A step with no change asks two numbers the same for every particle and does nothing more, the space loop and the sheet's alike (`docs/step_cost.md`, "A change of the flight pushes everything at once" and "Matter on the sheet takes the flight's push in its plane").

## The flight runs either way

The flight's speed is Base Speed times Flight Direction less Scale Flight times the frame's pace through the powers of ten (Frame Size's change since the last step, a second), held within Base Speed's range, all in `advance`.

- A step with no time, or in which Frame Size moves `METRES_CUT` powers or more (a film starting, looping, seeking), is a cut and flies nothing; the next is measured from where it left, so a jump never flings the field.
- Below 0 a particle flies away from the camera and is reborn once past the far end (`s_farZ`), just in front of the camera, at a depth drawn within one step of its flight (`NEAREST_BIRTH` the least): the field toward the camera run backward. A flight toward the camera draws no such number.
- Gravity is never scaled by the flight; the flows and matter in orbit do not fly, though a change pushes matter in orbit.

## Space grows between the flight's matter

With Expansion away from 0 every particle of the flight is carried from the field's middle, the point the camera circles, by the share space grew in the step (`expanded`), so its speed goes as its distance and from any particle the rest recede alike. What leaves is made anew at every depth alike (`expand`, `rebirth`), so a growing space stays evenly full, but within a still hole's turnaround radius, where space carries nothing: one drawn there comes from the far end, as with no growth, or the space round the hole, which no carry empties, would fill with matter at rest bound to it for good (14 standard deviations from a field four times as old at Expansion 0.3); and its light is stretched by its share of Far Redshift (`stretched`).

- **Each number is in its frame.** Past a lone still hole's turnaround radius the carry and Hubble's drag are flat space's, de Sitter's push as Newton has it, and a body's kept speed is beside the carry. Within it, round a hole that pulls, the hole's static frame is Kottler's (a hole that pushes, Gravity 0 or below, has no turnaround radius, and space carries all round it): a body keeps its speed beside the hole, w = dR / dτ, which Schwarzschild's pull and the growth's push H² R move along the radius (their terms in the angular momentum cancel), and nothing carries or drags it. Its clock against the camera's is F / sqrt(w_r² / g_0 + F (1 + w_t²)), F the well and g_0 g_tt's top (`energySq` over `wellTop`): Kottler's space parts from flat space along the radius by the root of g_0.
  - The frame a record keeps its speed in rides the sign of its alpha, `drift.w`: below 0 the hole's, −1 − alpha (`alphaOf`). A body that crosses the radius, or that the radius crosses as Expansion, Size or the hole change, has its speed handed over with its move by the far clock kept: the carry joins that move into the hole's frame and is left out of it into the carry's (`handOver`; its twin in `base_speed.ts`). Matter born in orbit and a torn star's debris are born in the hole's frame, the flight's matter in the carry's, and at Inertia 0, which keeps no speed, the flight's matter stays in the carry's.
  - A law that crosses Expansion near a hole is checked first against a scratch model of the fall in Kottler's static frame, before the step changes.
- **Round a still hole space that grows is Kottler's** (1918; McVittie's metric at a steady H, Schwarzschild and de Sitter's): a clock at rest R from the hole runs at the root of g_tt = 1 − r_s / R − (H R / c)², which shrinking space gives alike. The hole's one number in it is its growth, H r_s / c (`growthOf` in `units.ts`, the main hole's by the mass the step pulls with).
  - The hole's pull and the growth's push, H² R, balance at its turnaround radius, (G M / H²)^(1/3): 8.1 r_s at Expansion 1.2 a second round the default hole, 1.96 at 10. There g_tt is greatest and a body at rest stays at rest, and the camera's clock is taken as one at rest there (Bousso and Hawking count Kottler's time so). The hole's well is g_tt over its value there, and 1 past it, where what space stretches is Far Redshift's (`holeWell`; the step's `wellOf`, handed how far the turnaround radius stands past the photon sphere, worked out in doubles once a frame: `s_holeLift`). At no growth it is 1 − r_s / R. A lone hole takes it; a spinning hole and a pair take none yet (E38 of `docs/physics_plan.md`): on the pair's metric the clock takes no growth, and a carry slowed by a grown well beside it outran a fall 1.1 r_s from a main hole 7 r_s off the field's middle at Expansion 3.
  - The well stands in each still hole's climb (`climbed`), its far clock (`ownClock`, `energySq`), whether matter is bound (`boundTo`) and the carry's pace (`shellPace`), in the field's step, on the sheet and for the orbiting stars.
  - Its horizon stands where g_tt is 0 (`grownHorizon`), outside r_s by (H r_s / c)² of it while that is small: 1.001 r_s at Expansion 1.2, 1.084 at 10. A horizon takes a body where the well leaves `LEAST_CLIMB` (`grownCapture`, `noReturn`), so its light is under half a level there as at no growth. The step's far clock reads the well and is taken in its tortoise radius as at no growth (`ownSpan`; `docs/scene/step.md`), so its pieces ask no room of the horizon.
  - Growth is held to `GROWN_MOST`, 0.3843, where the horizon stands at 1.4536 r_s and the turnaround radius at 1.5016 (Expansion times Size 119.8): Kottler's metric holds a still hole up to Nariai's 2 / (3 √3), 0.38490, Expansion times Size 120.0, where the horizon meets the growth's own at the photon sphere and past which no place round the hole is at rest.
  - Precision holds the most short of Nariai's. Toward it the room between the horizon and the sphere it takes at closes as the square root of what is left, 9.2e-5 r_s at 0.375 and 2.37e-5 at 0.3843, where the step a float keeps of a place at the hole's depth is a tenth of it round the default hole (1.3 of the room round a hole of Size 1, 129 of it round one of 102): a place read to a tenth of the room reads the climb there to a tenth of `LEAST_CLIMB`. A float's place stalls no fall: on the step's model a body let go at rest in the hole's static frame, its place rounded to a float each frame, is taken in 11 frames round the default hole, 2 round a hole of Size 1 and 138 round one of 102, and alike with the most raised to 0.38489 for a trial. Past it the hole keeps its last well (the operator's standing word, 11.12.2026 and 12.12.2026, over the constant).
  - Gated: with no growth `s_holeLift` is 0 and each law takes 1 − r_s / R as before.
- Near a hole space carries a place as fast as light moves along the radius there: by a far camera's clock nothing moves along a hole's radius faster than the well's share of c, and the carry, H times the distance from the middle far away, is slowed as light is (`shellPace`, each hole's, by Far Clock's share as the body's own clock is), so at a horizon it carries nothing and no body stands above one.
  - Carried at H R whole, a body the far clock has slowed would be carried out as fast as it falls and stand above the horizon for good, from Expansion 0.04 a second round the default hole, and 1.3 r_s from a second hole in a shrinking space. Carried at the pace of the place's clock, sqrt(1 − r_s / R) (McVittie's shells, which pressure holds), it would stand where 1 − r_s / R is the square of space's speed in light's, lit: 1.12 r_s out round the default hole at Expansion 10.
  - A body let go where space carries it 2 r_s from the default hole is made anew in the frame Kottler's geodesic from there ends in, at Expansion 1.2, 3, 5, −1.2 and −5 (18, 19, 28, 16 and 13 against 17.5, 18.6, 27.8, 16.0 and 12.5); at the most growth one let go at rest in the hole's static frame halfway from the horizon to the turnaround radius, its place a float, in 11 against 10.68. Let go with space's carry there it leaves, as one let go with nature's flow does; at Far Clock 1 past growth 0.25 the carry is handed into the hole's frame at 0.9999 of light's pace, where nature's flow is slower (E56 of `docs/physics_plan.md`).
  - What it leaves out: round a spinning hole and a pair space carries matter as flat space's at any distance (E38), and the shadow's size takes no growth (E39).
  - Checked: `scripts/laws/birth.mjs`, "No body stands above a horizon in a space that grows or shrinks", which neither of those two carries holds; "In a growing space a still hole takes a body where its climb out of the well has left its light under half a level of the screen"; "In a growing or shrinking space a fall into a still hole takes the far camera's time of Kottler's geodesic"; "… matter keeps Kottler's circles round a still hole"; "A kept speed handed into a still hole's static frame and back is the speed it was"; `scripts/laws/stars.mjs`, "In a growing space a star keeps Kottler's circle round a still hole"; the mirror rows `holeWell` and `handOver`.

- Hubble's drag: the speed a body keeps beside its flight falls as space grows, as 1 / a, e^(−H) a frame at H Expansion's rate (`hubbleDrag`), and shrinking space raises it alike. It is taken in the flight's frame by rapidities, boosted there, scaled and boosted back, so it holds at any speed below light's; at Inertia 0 the step keeps no speed and there is none to drag. `scripts/laws/flight.mjs` holds it against 1 / a and space grown in steps against space grown once, the GLSL against its twin in `base_speed.ts` (`scripts/mirrors/rows.mjs`, `hubbleDrag`).
- What leaves: inside a still hole's turnaround radius nothing is carried, and what is bound there, under the barrier its well and angular momentum raise on its way out, stays as at no growth. Elsewhere, growing, what passes the far end or the side, `EXPANSE_SIDE` birth radii from the line of flight; shrinking, what falls within the middle's sphere, `EXPANSE_MIDDLE` of Field Depth, or stands past the far end or the side while its own speed carries it from the middle: the shrinking grows that speed as e^(|H| t) and draws the body back at |H| y, which stays below it, so it never comes back.

- Round a lone still hole in a growing space matter in orbit and on the sheet feels the growth's push H² R, and so do the orbiting stars (`stepOrbiters`' `push`, (H r_s / c)² in their units): stable circles stand only while Λ M² < 16 / 15⁴ (Stuchlík and Hledík), H r_s / c under 0.0205, Expansion 0.8 round the default hole, and past the turnaround radius nothing stays bound and space carries matter in orbit and in a jet. A shape is held by its spring on the screen, which the holes leave alone, and the growth with them. Otherwise matter in orbit, on the sheet, in a shape or in a jet is bound and is not carried.
- Gated: at 0 one comparison and no number drawn.
