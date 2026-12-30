# The start of the flight, placed on the scene

Read before a change to how the disc the flight begins in is shown over the picture and moved there; the rest of the hand on the scene is
`docs/ux_scene.md`.

- **The disc the flight begins in is placed on the scene itself** (`start_sight.ts`, `togglePlacing`): Place on scene in
  the Particles card, its row in the card of controls or the palette stands it over the picture as the camera sees it,
  its rim an ellipse and a knob at its middle. It is asked for, not shown by a resting pointer: at the
  defaults it lies under the hole.
- **While it is placed it alone answers**: the hole beneath is not picked up, sized or switched, and its handles do not
  show. A drag of the knob lays Spawn X and Spawn Y on the plane the disc stands in, as one named step; within 8 px of the
  line of flight it holds on to it, which Alt lets it pass, and Shift keeps it to one line. A drag of the rim lays Spawn
  Radius. A drag beside it turns the camera, so the disc is reached from the side too.
- **A middle outside the frame has its knob at the frame's edge**, hollow, 28 px in, and a drag brings it back in.
- **It ends** by a click or a tap beside it, Escape on the scene, or the same button.
- **Its keys, on the focused scene while it is placed**: W A S D move it by a hundredth of Field Depth, the square brackets
  widen and narrow it by a tenth, with Shift a fifth of that, each step told to a screen reader.
- **A move of its rows alone shows the disc for 1.2 s**, a preset or a link does not.
- **What a drag did is said**, since a slow flight shows its new start only as it comes: "New particles start here". Refill
  makes the field anew from the start as it stands (`sceneHand.fillField`).
