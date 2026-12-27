# How a pair is seen

A hole of a pair, and all that is its own, is drawn where the light that shows it left it and where the other hole's rays put it; what pulls stands where it is. `src/lib/pair_sight.ts` holds the laws, `layHolesSeen` (`src/lib/camera_pose.ts`) lays a frame by them. The pair's motion is [companion.md](companion.md)'s, one hole's images [front.md](front.md)'s.

## A hole is drawn where its light left it

- `holeLeft` solves how long ago that was on the hole's own path (`pairStood`: the pair some seconds before the frame, by the laws `stepPair` moves it by), counted from the light that leaves the pivot's depth straight ahead, as matter's is ([front.md](front.md), "The image"). At the default Distance, seen from the edge, a hole is drawn up to 36 pixels from where it stands.
- So a hole has two places. `holeX`, `companionX` are where it is drawn: its shadow, ring, lens, spin, disc and flows. `holeWorldX`, `companionWorldX` are where it stands: its pull, the sheet's wells, the centre the two keep.
- `mainCarried`, `secondCarried` (`HoleCarried`) hold the difference along the camera's axes, with the hole's speed when that light left it and the turn it is seen by.
- **Over a diagram the holes stand where they pull.** While the sheet, the lattice or what lies on them is drawn (`sheetDrawn`), the delay is taken by what is left of its share, so a shadow stands on its well.
- The blast's echo counts the pair by its clock from now, so it is handed the places the holes stand at (`layNow` in `blast_echo.ts`).

Changes with it:

- A new thing at a hole reads where it is drawn; a new thing that pulls, or lies on a diagram, where it stands.

## What is a hole's own goes with it

- **Its own space** reaches from the hole its mass's share of the gap, whole within a third of that and none past it (`ownShare`, `behind_glsl.ts`).
- **The field's matter there is counted in the hole's frame** (`inHoleFrame`, `ownLine` in `step_seen.ts`): its line and its stepped past lose the hole's speed and fall, and the time its light took is solved from where the hole is drawn. So matter that keeps its place beside a hole keeps it beside the shadow, however long its light takes to climb out.
- **An image goes on with its hole.** A stroke starts where the frame before left its end: its start is read from the place carried on with the hole (`went`, how far on the picture and in depth each hole is drawn from where the last step drew it), a lone hole's that a key or a hand moves too.
- **An orbiting star** there moves with the hole (`turnedOrbit` in `line_shaders.ts`); between the holes, or round them both, it is drawn where it is.
- **A hole that moves is seen turned**, whole, by the aberration's angle (`carriedTurn`): its spin and Horizon Grid (`spinsAtHoles`), its flows and traced disc (`carryFlow` in `flows.ts`) and its matter by one turn, since the light of the far side leaves before the near side's.
- **Its gas shines as a moving hole's**: a flow's light and the traced disc's are shifted in the hole's frame and carried into the camera's, 1 / (γ (1 − β · n)) along the way the light comes, and climb out of the other hole's well (`flowBeside`; `discPair` in `composite_bodies.ts`).

Changes with it:

- A new thing round a hole of a pair takes `ownShare` for how far it is the hole's, and `HoleCarried` for where the hole took it. The share is one text, read by the step and the lines.

## Each hole is seen through the other's rays

- The other hole stands at a finite distance, so its light takes only part of the bend the sky's takes: a place z behind the one that bends and b beside it is moved r_s (sqrt(z² + b²) + z) / b away from it in the weak field, 1 r_s at its very depth.
- **One law moves a hole and its matter.** `layBent` solves the ray through three places of the farther hole's plane and lays what it finds as a parabola (`BENT`): a place seen at the tan x of its angle from the bending hole by a straight line is seen at x + P(s) / s. The composite reads a pixel's place by it (`bentBeside`, `bentBehind` in `composite_lens.ts`), matter's second images take it (`besideMoved`), and its primary ones the same ray's table (`imageShift`), their own hole's rays first.
- **An image's light is its area's by both holes' rays**: the other hole's stretch of the picture there multiplies its own hole's (`imageGain`, `besideMoved`'s `map`; a line's quad, `mappedBeside`), so matter round a hole behind the other is as bright on each pixel as the disc the composite traces.
- **The nearer hole is measured first** (`u_pairDepth_behind`): the farther one's shadow, ring and disc are read through its bend, the parabola over their near space and the traced ray's share past it, and are hidden in its shadow. Of the nearer one the parabola falls as the square inside the places it is laid for (`room` below 0), so it stands on the picture once.
- **A ring's line is as wide as a pixel** of the screen on the plane it is measured on (`holeStep`, `ringLight`): where the other hole's lens lays a ring thin, it is dimmed by what it loses and stays whole.
- **Each hole answers for itself** what stands in front of it (`layLensFronts` in `lens_trace.ts`): with one behind the camera the other keeps its ring, its layer in front and its images.
- **What is drawn at a hole off the middle of the picture is laid on the plane square to its direction**, matter's images as the shadow (`imageShift`; [lens.md](lens.md)), and a spin, a grid, a disc and a planet are handed in along that line (`holeTurn`, `discSeen`).

- What the two holes' bends taken one by one leave out, in pixels, and a trap in `movedBy`: [pair_light.md](pair_light.md).

Changes with it:

- A hand that carries the second hole asks `secondCarriedTo` for the Distance and Orbit Phase that show it at the pointer: `secondPlaceFor`'s place, moved by what the light's time and the rays make of it until the miss is gone.
- The parabola is solved backwards in two texts, `bentBeside` for a pixel and `besideMoved` for an image: a change to one goes into the other.

Checked:

- `pnpm test`, `scripts/laws/pair_sight.mjs`: what stands at each horizon against the composite's place of it, an image's light against its area, a stroke's start against the end before it, a hole against its own path, bodies at rest beside it through the step's text, a flow's and the disc's light against the photon carried between the frames, the stars, and the traced disc of a hole off the middle against its strokes.
- `scripts/laws/world.mjs`: a carried hole lands on its point; what stands in the hole's place shows the side it has toward the camera.
- Stills: the Triple preset, whose second images are whole, and a flight between the holes with the main one behind the camera.

Gated:

- The composite's part is behind `u_companion_radius`, the lines' and the bodies' behind the second hole's radius, the step's in the pair's own text (`STEP_PAIR`), the flow's light behind `u_beside_size`.
