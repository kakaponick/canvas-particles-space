# Audit source: the particles' step

What the audit of 07.12.2026 read in `src/lib/field_step.ts` at commit `9043e5a`: the step's vertex shader
(`fieldStepVertexShaderSource`), without the texts of the shape's census and the gas's census. No subagent
read this file, so its findings are here. It is source material for `docs/physics_plan.md`, whose packages
cite a finding as `step 2.4`.

- Line numbers are those of that commit: go by the symbol.
- Everything here was read in the code. Nothing was run: no number below was measured.

## 1. Simplicity

1. **Four loops, two of them mirrors.** `stepFlat` (1584–1840) and `stepSpace` (1850–2114) hold the same
   laws twice; `stepSheet` (1087–1190) and `stepShape` (912–1007) are the third and fourth. The file's
   header: "A new law of the particles is a few lines of stepFlat and of stepSpace".
2. **Every law once for `hole` and once for `second`.** In `stepSpace`: the pull 1920–1933 and again
   1934–1947, the turn of space 1982–1990 and 1991–1999, the ring's light 2018–2030 and 2031–2044. In
   `stepFlat`: 1652–1667 and 1668–1683, 1707–1719 and 1720–1732, 1759–1770 and 1771–1783. `STEP_KEYS`
   carries the pairs by name (`holeX` / `companionX`, `captureRadius` / `companionCapture`, `spinRight` /
   `companionSpinRight`, `holeWorldX` / `companionWorldX`, `holeVelX` / `companionVelX`).
3. **One shader, four jobs.** It moves a particle (the loops), lights it (`climbed`, `heated`,
   `dopplerShift`, `stretched`), draws it (`seenStroke`, `stroke`: width, pulse, Light Spread, the reveal,
   the clip) and sorts it into a layer (`behindShare`, `rayMove`, `ownShare`, in `stroke` 1537–1576). The
   loops hand `stroke` and `rebirth` their results through globals (455–490: `moved`, `strokeEnds`,
   `strokeAway`, `rideFrom`, `rideTo`, `strokeLook`, `strokeMeasure`, `sheetLaid`, `reborn`, `horizonAt`,
   `horizonRadius`, `gasGrade`, `gasRight`, `gasUp`, `strokeShift`). The reason is in `main` (2184): a
   card's compiler writes a function out again wherever it is called, so each loop is called in one place.
4. **A particle's kind is packed into a number that means something else.** `place.w` is the particle's
   share of the flight speed, and also: above 0 it flies, 0 it is matter in orbit, -1 a torn star's debris,
   `SHEET_PLACE` (-2) it lives on the sheet, `LINE_PLACE` (-3) and below the magnetic field holds it
   (429–433), with `GAS_LEAST` as a bound. The same trick: `look.y` is `CLAIMED` plus a rank or 0; the sign
   of `style.y` is the side of the holes; the sign of `deposit.z` is which hole; a colour's bytes ride in a
   float under `COLOR_KEPT`. The comparisons are spread over the file (`place.w <= 0.0`, `place.w > 0.0`,
   `place.w == SHEET_PLACE`, `place.w <= LINE_PLACE`).
5. **Not physics, in the step.** `stepShape` with `SHAPE_SPOT_GLSL`, `claimRank` and the census shaders
   (2243–2335); the reveal behind a blast (`s_revealRadius`, 1472–1476); the pulse (1463); the light a
   capture and a skim leave in the ring (`s_ringCaptureEnergy`, `s_ringSkimEnergy`).
6. **Packed uniforms named by a comment.** `u_shape[8]` (380–390), `u_ride`, `u_gas`, `u_sheetWell`. The
   step's own numbers are the pattern to copy: `STEP_KEYS` is checked against `StepSettings` by the
   compiler and `STEP_DEFINES` (120) writes each `s_<name>` from the one list.
7. **Numbers with no name and no knob.**
   - `0.02`, what Orbital Force is multiplied by (1623, 1886).
   - `0.5`, the least a frame's Viscosity leaves of the speed round the hole (1153, 1799, 2059).
   - In `magnetise`: `0.9` and `1.1` of the last stable orbit (1339, 1341), `0.8` and `1.2` of the lever
     (1345), `0.5` and `2.0` of Field Height (1326, 1349), `0.25` of the distance (1361).
   - `0.05`, the scatter of a torn star's debris round its place (1256).
   - `0.3 + 0.7`, a newborn's alpha, and `2 + r^5 * 98`, its speed (1415, 1426).
   - `0.1`, the floor in `circularSpeed` (533); `0.004`, the floor in `climbed` (619).
   - `1.2` and `1.5` in `sheetBirth` (1068–1069); `1.05` and `0.5` in `orbitBirth` (1210).
   - `EXPANSE_SIDE`, `EXPANSE_MIDDLE`, `SHEET_ESCAPE`, `MOST_BETA`: named, with no word on whether frame
     time, memory or precision holds them.
8. **Streams of random numbers told by magic multipliers.** Each `own*` function draws from a pair of
   constants of its own (647–675, 882, 916–917, 2133, 2166); nothing lists the streams, so two could collide
   unseen.

## 2. Realism

1. **At Inertia 0, the default, a push is a displacement.** `inertiaOver` (576–582) gives `(0, 1, 0)`: the
   force moves the particle once and no speed is kept, so its speed follows the force and not Newton's
   second law. `inertial` is then false (1609, 1873) and the frame is one piece (1690, 1953).
2. **Orbital Force is a pull turned sideways.** `cross(swirl, from) * (pull * orbitScale)` (1929; flat
   1662) with `orbitScale = s_orbitalStrength * 0.02`: at the default 40 the push round the hole is 0.8 of
   the pull toward it, and it is no force of nature.
3. **Gravity ends at Gravity Reach.** `distSq < reach * reach` (1923; flat 1655), 5 radii by default, the
   second hole's scaled by its size; matter in orbit is exempt (1625, 1884).
4. **The flight is a slide along z before the loop** (1859; flat 1592), by `place.w`, which runs up to
   `1 + s_speedVariance * 100`. It is no part of the angular momentum (`momentum`, 1927), of the clock
   (`ownClock`, 1931) or of the Doppler shift (`moving`, 2102): matter that flies at the camera is not
   bluer.
5. **The integrator is first order with a varying step.** A kick then a move; a piece is `FIELD_PIECE`
   (0.1) of the distance over the speed, `FIELD_STEPS` (8) at most, and the last piece takes what is left
   of the frame (1954). The distance is floored at one unit (`sqrt(max(distSq, 1.0))`, 1925).
6. **A capture tests where a piece ends** (2005–2012; flat 1743–1752), not the move: a piece longer than
   the horizon is wide steps over it. The flight's slide is not tested at all.
7. **Three surfaces of no return in three loops.** In space a sphere of `s_captureRadius`; flat, a circle
   on the screen at any depth (1741–1752); on the sheet the photon sphere, `sheetWell().y` (1025, 1119),
   with no Event Horizon in it.
8. **The spin is Lense-Thirring, first order.** `spaceTurn` (557–562) is c r_s^2 / (2 r^3), held at r_s;
   its push is along the radius, `(3 + s_dragFalloff) * spaceTurn * dot(spin, momentum) / r^2` (1930). The
   last stable orbit is 3 r_s whatever the spin, in `magnetise` (1338) and in `discHeat` (632). `stepSheet`
   knows no spin (`sheetPull`, 1047–1059).
9. **Viscosity removes angular momentum** and carries none: `around * max(1.0 - s_viscosity * turned, 0.5)`
   (2059; 1799; 1153).
10. **The gas is a map of means.** One map round the main hole (`gasOfMain`), in its equator; `gasMeet`
    (800–826) relaxes a particle toward its cell's mean; `gasPush` (835–841) pushes with a sound speed of
    Pressure times a circular orbit's speed. No energy, no height, nothing round the second hole.
11. **Two holes are two pulls added**, each with its own `wellPull` about itself (1934–1947).
12. **Light.** `climbed` (617–623) keeps (1 - r_s / r)^2 and counts r_s with `2.6`, not `SHADOW_RADII`;
    `dopplerShift` (589–596) is exact but takes the straight line to the eye (2104), and its light is
    `exp2(s_beam * shift)`; `heated` is the fourth power of `discHeat`. A stroke's brightness is its speed
    on the screen (`glow`, 1520–1523), and what did not move draws nothing (1812).
13. **Speed has a limit in one loop only.** The speed kept is the one a body's own clock counts, without
    limit, but `stepSheet` holds it under `MOST_BETA * light` (1116).
14. **Expansion's redshift is its own knob.** `expanded` (727–730) carries a particle from the middle of
    the field by `exp(s_expansion * s_frameScale)`; `stretched` (745–749) takes 1 + z = 1 + Far Redshift
    times the share of Field Depth, whatever `s_expansion` is.
15. **What a horizon takes is made anew at the far end** (`rebirth`, 1371–1428). The particles are tracers
    of a steady supply; the hole's mass is Black Hole Size.
16. **The magnetic field is a bead on a wire that is given** (`magnetise`, 1306–1366): the lines' shape
    (`fluxOn`), their rate and the tie are laid down, and the gas does not move the field.
17. **A torn star's debris is scattered by free numbers**: `0.05` of its distance and Debris Spread of its
    speed (`burstBirth`, 1254–1257), not by the tide's energy.
