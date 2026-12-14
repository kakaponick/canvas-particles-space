# The blast's light over the dust's sheet round a moving pair

Part of the blast's echo round a pair that moves or spins (`docs/scene/echo_moving.md`). Where a hole outruns the blast's light the table takes a pass of its own, `docs/scene/echo_outrun.md`.

## The blast's light round such a pair is a table over the dust's sheet

- **The blast's light round such a pair is a table over the dust's sheet** (`echoSheetFragmentShaderSource`): the turn and a spin off the axis break the symmetry about the line through both holes that the still pair's table rests on, so a texel is a place of the sheet itself, one of 256 angles round the foot of the blast on it and 128 distances, read at the texels' centres by its lit texels. Each is light shot from the blast through the pair as it stood when the star exploded, the frame's pair taken back over the blast's age (a circle's turn, or its clock's), and moving on from there.
- **The sheet's table is laid in the sheet's own frame** (`echoSheetShape`): along the blast's direction from the camera and the main hole's from the blast as it stood then (that hole on the line of sight, the turn's axis; with no turn the camera's right), its angles counted from a quarter turn before the hole's side, which keeps the texels behind either hole, where the shots are many, off the table's seam; every number of its shape rounded to a ten-thousandth, which moves the light-time read at a grain by 0.0002 r_s / c and the blast's own to the camera by 0.00019, of the table's bar of 0.02. A camera turning about itself (Hand Float) turns that frame with it; the composite is sent the frame's axis as the camera sees it (`u_echoSheetAxis`).
- **It is traced when that shape moves** (`prepareMovingEcho`): a pair whose Blast Clock runs with the scene goes back to one pair at the blast every frame, on its circle, closing or turning its plane, and traces it once, however the camera sways; its clock is part of the shape, the line, the plane's normal, the spins' sum, each hole's spin and the one they leave, as they stood at the blast, laid in the sheet's frame and rounded as the rest. The camera's distance along its line of sight asks the blast's own shot to the camera again and no trace. A Blast Clock held or run at another pace (a blast at another moment each frame) and a camera that moves round the pair trace it on every frame (`docs/composite_cost.md`).
- **The table is laid from the blast's light front** (`ECHO_FRONT`, `layFront` in particle_renderer.ts, F42 by way B,
  14.12.2026): a place is lit at the least of its images' times wherever light reaches it (F26's law), and light
  reaches every place a hole has left, which lies in the blast's future, whose edge is the blast's light; only a place
  inside a hole for good stays dark. Launches over the whole sky, 512 round the sheet's foot direction by 257 rings of
  polar angle, are each marched from the blast by the search's own pull and steps, with no cut at half a turn, a band
  of eight rows at a time, each keeping its first three crossings of every row's sphere, outward and inward (a
  transform feedback, no texture). Each row then takes the triangles between neighbouring launches whose three
  crossings are one wavefront's, by the lab's thresholds (`scripts/lab/sheet_front.mjs`: as many crossings each way
  and landings within 0.5 rad, or as far as the rays go together; past the holes' rows times no farther apart than
  the slowest light crosses the landings), laid on its line of texels at the depth of the light-time, so each texel
  keeps the least of all crossings. A place a hole has left is lit as one a hole outran: by the light that goes round
  the hole. A fixed sky stands for the lab's halvings (a simplification, the comment over `ECHO_FRONT`): light in a
  sliver of launches narrower than 0.012 rad, a triangle about the foot direction or across the table's seam, lays no
  texel, and the search below lights those alone, drawn at the depth no front's light holds.
- **A texel the front leaves dark takes the search's first light** (`echoMovingLeg`, F31), aimed in a frame whose axis is the direction
  the blast's light meets a hole in: where the hole stands once the pair has turned for the light's time over the
  hole's distance, as the light a still hole bends lies round the hole's own direction. A place clear of both holes,
  or nearer the blast than the hole before it, is found by Broyden's steps on the launch's tilt. A place behind a hole
  (farther than the hole, within the cone the hole takes of the blast's light and 0.15 rad) is sought in planes
  through the axis: in each a bracket on the launch's angle from the axis, between the rays the hole takes and those
  that land farther out, for the light that lands at the place's angle in the plane, and from plane to plane the
  secant on that light's miss out of the plane, the plane turned round the axis, its first turn 0.15 rad. Round a hole
  that moves or spins the light that reaches a place leaves in a plane turned up to some two radians from the place's,
  and by the axis the miss out of the plane turns with the plane by as little as a twentieth of the turn: a step on
  both angles at once ran off or stalled there, and the axis moved into the plane of a shot's light aimed it at the
  later light. The search starts on the place's side, half the shots at most, then the other, and the place takes the
  first light: round the closing pair the far side's comes up to 1.1 r_s / c sooner. Where the other side found no
  light, or the place's side's, the search starts again opposite it, where neither found any, from square to the
  place's side either way, and a plane is left once its light bent less than the place asks gets as far as the place's
  distance no sooner than the light in hand. At most 96 shots, 12 a plane and 8 planes a search, taken at the still
  pair's miss (0.002 of the distance) or, a plane's or a search's spent, within five of it. Over every fourth texel
  each way of 22 tables round ten pairs (the five of the mirror rows, two held still with spins, three wider; the
  blast 75 r_s off and 25 r_s / c old, face on with the sheet through it and edge on 13 r_s behind it; and the bench's
  two), against the sky's first image: of the ten tables round the mirror rows' pairs 640 of 20 383 texels stood dark
  or lit by a later light before F31, up to 2.8 r_s / c late, 12 since; 14 of 44 881 over all 22 (8 dark, 6 later, all
  face on, by a hole), and a texel takes 3.6 to 10.8 shots on the mean. The bound is the search's: the table's time
  follows its slowest texels, those a hole leaves as their light gets there, lit at 48 to 96 shots, and 943 of those
  tables' 720 896 that run to it dark, a few dozen a table by a hole (the sheet table 2.0 to 2.3 times its time at 32
  shots, F38); at 48 shots 19 texels of the survey lose their light, at 32, 313. Alone, the search left 2 751 texels
  face on dark by the holes: the march leaves light past half a turn, and the search does not find light that goes
  round the hole the place stands by (F42), which the front lights. `node scripts/lab.mjs sheet` reads the search's
  twin, texel by texel, against the reference front; the card's front has no twin there yet (F42).
- **The shots march in the pair's own frame** (F37): a launch is turned out of the aim's frame and where it lands turned back, so the march reads the pair, its turn, spins and clock as the pass is sent them; laid into the aim's frame, some forty numbers stood live through every shot's march (`lab.mjs hlsl --loops`: 204 components into the march's loop, 171 so). The aim's axis is the hole's unit direction: a pair that closes brings the hole in from where it stood at the blast, and that place over its distance at the blast, a pole shorter than 1, skewed the frame, the card's leg and its twin skewing the clock each its own way (3e-3 r_s / c apart at (5, 3, 1) round the closing pair) and both up to 0.16 r_s / c off the first image.

Checked (`scripts/laws/echo.mjs`, `scripts/mirrors/rows.mjs`):

- `echoMovingLeg, round <a pair>`, a row each of the five pairs (14.12.2026), the sheet table's pass, against the same light followed in steps forty times finer: within 1.5e-4 of its light-time in doubles and in a card's floats (the most at (5, 3, 1) round the closing pair, 3.1e-3 before F37's unit pole), at 26 places round four pairs (equal holes 5.7 r_s apart; Size 0.5 at 6; Size 0.7 at 20.8 with Light Crossing 3; equal holes closing at Inspiral 1 with Precession 1). Round the first with spins 0.88 and 0.78 off the axis its 7 places stand in a row of their own, `echoMovingLeg, round a close spinning pair`, which waits for F31: (5, 3, 1) r_s, by a shadow's edge, is dark at 32 shots and lit at 48.
- The sheet table's shape, rounded, against the frame's own (`scripts/laws/echo.mjs`): the blast's light-time read at 117 grains of two pairs under three lines of sight within 0.000197 r_s / c, the blast's own to the camera within 0.000187 (the law under a tenth of the bar, 0.002). Its traces in 60 frames on the stand-in: 1 for a still pair under Hand Float, for a turning pair whose Blast Clock runs, and for that pair round a hole of Spin 0.9 at Precession 1, at Inspiral 0 and 1; 60 with the Blast Clock held.
- The sheet table's pass is sent each uniform its text names (`scripts/laws/echo.mjs`, on the stand-in): sent by another name it stays 0 on the card, and the table, traced for no pair, read 0 everywhere, which drew the echo's ring 5 r_s ahead of its place.

Gated: in the moving pair's variant (`ECHO_MOVING`), the sheet table's pass as the still pair's table's (`docs/scene/echo_pair.md`).
