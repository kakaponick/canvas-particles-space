# Props: man-made things modelled for a film

A prop is a solid the scene has no law for (a probe, a clock, a telescope, a station), modelled and lit by Bob, a
headless path tracer, from a script of a few dozen lines, and laid over the frame as an `image`. It turns, it is
lit from the side the film's light is on, and its text changes it. A photograph or the ai-service's picture serves
what a short script models badly: a planet's surface, a landscape, a face (craft/shapes.md).

A prop is flat to the scene: no lens bends it, no gravity moves it, no shift reddens it. What falls into the hole
is the shape `body`. Keep a prop on the near side of the hole and clear of the Einstein ring, where a real one
would show no bending either.

1. **Model.** `node scripts/prop.mjs new <film> <name>` (`new pictures <name>` for a prop any film may use) writes a
   script to start from; `bob spec` is the language, `films/pictures/probe.pipe` a whole prop. `draft` draws it on
   grey in a second. Done when the draft shows the prop whole and each warning printed is answered or meant.
2. **Light it as the shot does.** `key` points from the prop to the film's light: a prop on the hole's left is lit
   from the right, `(0.85, -0.5, 0.3)`, in the disc's or the star's colour. The sky is black but for a trace of fill:
   a metal shows only what it mirrors, so it goes black away from the key; roughness 0.4 and up, or paint, keeps
   its form.
3. **Turn it.** Give every part one `pose` that reads `turn`, and leave the light and the camera still: a camera
   that circles the prop carries the light round with it. `wear=0` on a metal, since its smudges stay in place while the
   part turns through them.
4. **Make.** `make <file.pipe> --frames n` lays the frames on one picture. A film dissolves from frame to frame, which
   hides steps of about a degree: 90 frames for a quarter turn, whatever the seconds. A whole turn in 90 steps
   by 4 degrees shows a thin boom twice. Draw a frame as large as the film shows it (`--size`), and keep the
   picture under about 4 MB, since the page loads it with the film.
5. **Lay it.** Paste the shape `make` prints. A whole turn is keyed to the count of its frames, a part of one to the
   last frame, a frame past which it jumps back to the first. `width` keyed makes it come nearer; `fade` 0 on a prop that
   leaves by the frame's edge or a cut, since a solid half faded shows the disc through it.

Commit the `.pipe` with its picture: `pnpm lint` holds the picture to its script. `probe.png` (a space probe, `grid`
[6, 15], a quarter turn about its dish's axis, lit from the right) is ready for any film; another light or turn is
`--set "key=(-0.85,-0.5,0.3)"` or `--set "sweep=180"` on a copy.
