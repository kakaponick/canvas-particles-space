# Mouse Look: the camera as in a game

Read before a change to the mode in which the mouse alone turns the camera (`takeMouse`, `freeMouse`, `lookMoved` in
`particle_canvas.tsx`, `lookTurn` in `camera_hand.ts`). The rest of the hand on the scene is `docs/ux_scene.md`.

- **The mouse turns the camera at once and with no end**: under the pointer's lock, the cursor gone, every move turns Orbit
  Angle and Elevation, 0.12° a pixel times Mouse Look Pace, and moves no other setting but Auto Orbit, which gives way. The
  camera looks the way the mouse goes, down in the hole too, where a drag takes the sky the other way; Invert Vertical Drag
  turns up and down round.
- **A click takes the mouse and a click gives it back.** The switch turned on takes it, and with it on so does any click on
  the scene, in place of what a click does there. It is freed by a click of the left or the right button (lifted within
  400 ms, no menu opened), by Escape, the switch, a pause, the window left and the focus gone from the scene (the palette, a card).
  The browser refuses it for 1.25 s after Escape alone: the page says that it is taking the mouse and asks again once that is over.
- **Its pace is set while it is tried**: the wheel with the left button held turns Mouse Look Pace (`wheelPace`), said over the
  picture, and holds on to the default.
- **While it has the mouse** a hole that follows the cursor goes to the middle of the view, the wheel zooms about the middle
  and the scene's keys work. The hints of the click and of the pace stand over the picture till each is used, and nothing else does.
- One hold of the mouse is one step of the view's history, however long it rests.
