# A render that stops goes on

The rules of `render_copy.ts`, `copy_file.ts`, `state_file.ts`, `mcp/render_keep.mjs`, and of `tell` and `goOn` in
`film_render.ts` and `reel_render.ts`. What a seek's copy holds is [player.md](player.md)'s, "Every film seeks"; what the
scene and the renderer keep from frame to frame is `docs/render.md`'s.

- **The same command sent again goes on** from the newest copy of the render it finds, on the machine that began it. A render
  is found by its film with its pictures, sound and quality, by the page and the encoder's code, by the card, and by its
  place. Where one of the first three has changed, the render says which and begins at the first frame. `SPACE_KEEP=0`
  leaves nothing and goes on from nothing.
- **A copy is the whole of what the next frame reads**: the main thread's numbers, the matter's records and the pictures'
  last light times, the ring's light, the stars' traces, the disc's map, the trails and the lines, and what the render has
  told of its frames so far. The next frame drawn from it is the next frame of the render that left it, byte for byte, on
  one card.
- **What is not in it is made again**, from numbers that are: the tables a key names (`load` in the renderer), what a film
  hands its scene (the title's words, the shapes' places, the maps), and the Earth, which a film paints whole each frame.
  Exposure, glow and every lag are numbers of the frame or of `own`.
- **A new thing the scene carries needs no word in the file**: the copy is walked as it stands. A new part of the scene does
  not build until `PARTS_KEPT` (`scene.ts`) says whether it is copied, and an object no name is found for (`names`) stops the
  copy by its place in the scene.
- **A second view is opened before its numbers come back** (`openSecond`): a scene just made has none until a frame asks for one, and
  numbers with no place to go to stop the render.
- **The trails may be left out** (`keepsTrails` false; `LAID_AGAIN`): the frames after the copy lay them again, and the last
  stray level of a pixel went after 162 frames of 60 Hz at the default Trail Fade. So a render's own copies hold them, and
  one that must stay small does not. At Trail Fade 0 the light never goes: such a film's copies hold them.
- **A copy falls on a key frame** of the video, at least a minute after the last and taking 2 % of the time between them at
  most. The video is written in fragments, one a key frame, so a killed encoder leaves whole ones; the frames past the copy
  are cut off, and the parts are joined as they were encoded. The last fragment may be gone with the encoder: two copies are
  kept, and the one whose frames are all in the video is taken.
- **What it costs** (RTX A4000, 24 000 particles): 28 MB a copy at 720p, 38 at 1080p, 137 at 4K, 5 without the trails, and the
  page held 0.1 to 0.4 s for each. On the disk the video so far and the two copies stand in the pod's folder (`POD_KEPT`,
  the temporary folder elsewhere) until the render ends, or for two days.
- **It takes the encoder outside the browser**: Chrome's own writes no file a killed render leaves. A reel is copied while
  one clip alone is open, a looping film until the scene its end dissolves into begins.
- **A pod that is gone takes its copies with it**: nothing of them is sent home.

## A copy at a frame, a render from a to b

`film.render` in the page takes them. A film cut over pods is their user ([parts.md](parts.md)): its copies come of a walk
(`film.walk`), which draws nothing, and are read here as any other.

- `keeps`, an address, `keepsAt`, the frames that come next after each copy, and `keepsTrails` leave copies at those frames;
  the address is `/__film/copy/<token>` of `openStudio`, whose `copies` hand each to a `keep(file, frame)`.
- `goesOn`, the address of a copy, `from` and `to` draw the frames from `from` up to `to` into a file of their own. Frames
  between the copy and `from` are drawn and not shown, so a copy without its trails is taken the length of its light before `from` (parts.md, the run-up).
  With no copy, every frame before `from` is stepped.

## Checks

- `node scripts/lab.mjs resume`: a scene just made goes on from a file, the picture's bytes and every number, in the scenes
  the card's own memories work in.
- The laws of `scripts/laws/resume.mjs`: every number of the main thread, over scenes; `RESUME_ALL=1` over every preset.
- `node scripts/resume_check.mjs <film>`: the film rendered, killed and sent again, by the bytes of its frames. After a change
  to these files, on a film and a reel.
- `node scripts/keep_cases.mjs`: which render may go on from which leavings, and the video's join, after a change to
  `mcp/render_keep.mjs`.
