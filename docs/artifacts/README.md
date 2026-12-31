# Artifacts

An **artifact** is what a picture of the scene shows and no law puts there, whoever leaves it: the simulation, a shader, the
browser's canvas, the encoder. This gallery holds the pictures of every one met, so that it is known by sight the next time.

- **A picture looks wrong**: look through the pictures below first. `Told by` says whether it is the same artifact, `Cure` what
  to do; one that is cured and shows again has lost its cure, so look there.
- **An artifact is met**: it gets an entry, newest first. Another look of one that stands here is another picture in its entry.

Done when the entry has its four lines and its picture shows the artifact to one who has not read them.

```
### <what the eye sees> (YYYY-MM-DD)
![<what to look at, and where in the picture>](<what_the_eye_sees>.webp)
- Shows: the film or scene, its second and size, the card and the browser; what brings it out and what hides it.
- Told by: the number or the shape that tells it from its like.
- Cause: what leaves it; or `not found`, and what was ruled out.
- Cure: what takes it off and the file that holds it; or `none yet`.
```

## The picture

- It is cut from exact stills (`space.mjs still <film> <out.png> <second>`), since a JPEG and an mp4 have artifacts of their own.
  One of the encoder, or one seen only in motion, is cut from the film's frames, those that show it side by side.
- The artifact stands on the left, the same place without it on the right; one with nothing to hold it to stands alone.
- The cut is small and enlarged by a whole number, each pixel a square, over a smooth bright place of the frame:

  `ffmpeg -i with.png -i without.png -filter_complex "[0]crop=60:45:111:718,scale=iw*12:ih*12:flags=neighbor,pad=iw+12:ih:0:0:white[a];[1]crop=60:45:111:718,scale=iw*12:ih*12:flags=neighbor[b];[a][b]hstack" -frames:v 1 -lossless 1 <out>.webp`
- It is in git, under 300 KB; the whole frames stay in `films/out/<task>/`.

## The gallery

### The whole frame white at a head turn (2026-12-31)
![Left, a frame white from edge to edge; right, the same view three degrees less turned: stars and strokes on black](white_frame_at_a_head_turn.webp)
- Shows: the page's defaults with `cameraFloat` and `cameraBank` 0, at 1280 by 720 on this machine's card under
  `SPACE_HERE=operator`, `cameraLookYaw` 86 on the left, 83 on the right; 84 to 89 either way, and `cameraLookPitch` 88, are
  white, 82, 83, 90, 98 and 105 are not. In a fly-by of the `Traced Disc` preset at `cameraPitch` -72 it comes from a look of
  about 70 and stays for seconds. `fieldEnabled` false takes it off; the traced disc, its flows and `cameraOwnSpeed` do
  not.
- Told by: `Picture:` `light 100%, its middle at 0.50, 0.50; 0% black; 100% burnt to white`, every pixel white, with no
  shape in it.
- Cause: not found. The field's particles make it (it goes with `fieldEnabled`), when the view lies nearly square to the
  flight; where in the field's stroke the projection runs away was not traced.
- Cure: none yet. Meanwhile three-d.md, "A head turned square to the flight".

### Straight edges and a white arc through clouds (2026-12-30)
![On the right a white band with a straight side stands on the clouds, and a smooth grey field lies before it](straight_edges_through_clouds.webp)
- Shows: the preset Pacific Dawn once the wheel backs the camera off by a thirtieth, at 960 by 540 on an RTX 3070 laptop, with Photographed
  Light 0 as with 1. The preset's own view ends short of it.
- Told by: a side as straight as a photograph's, which goes with the ground as the camera moves.
- Cause: the map itself, `films/pictures/pacific_clouds.jpg`: its clouds are measured from the crew's photographs inside their frames and
  told by GOES-17 round them (`state` of `pacific_clouds.py`), and the two meet unmixed along the frames' sides.
- Cure: none yet. The two are to be mixed over a width in `state`, and the map made anew, which wants a card of 24 GB.

### A dark line a pixel wide beside a shape (2026-12-30)
![Left, a dark column in the middle, across the pale streaks; right, the same streaks whole](dark_line_beside_a_shape.webp)
- Shows: a shape stroked or filled over the frame, one with a glow farthest from it, on an RTX A4000 in a pod's Electron (Chromium 156, its
  canvas by GL over Vulkan). It lies along the ends of the box round all that was drawn since the scene's picture, up to hundreds
  of pixels from the shape. Round a lone glowing circle the right half of that box also stood a pixel aside.
- Told by: a column or a row a quarter darker than both its neighbours, straight to the pixel; where the frame is black it is not seen.
- Cause: the browser smooths a 2D canvas by four samples a pixel (Skia's dynamic MSAA), and one of the four is missing there.
- Cure: `--msaa_is_slow`, `SMOOTHED_BY_SHARE` in `mcp/studio.mjs`. A viewer's own browser has no such switch: `fillRounded` in
  `src/lib/film_captions.ts` lays a plate in a way that leaves none.
