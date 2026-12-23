# The nebula

Keys: `nebula`; its clouds `nebulaSize`, `nebulaSparseness`, `nebulaDepth`; its gas `nebulaMach`, `nebulaFilaments`,
`nebulaRoughness`; what lights and darkens it `nebulaLit`, `nebulaReach`, `nebulaDust`, `nebulaScatter`, `nebulaStars`; its
colours `nebulaHydrogen`, `nebulaOxygen`, `nebulaStarlight`; its drift `nebulaDrift`, `nebulaDriftAngle`,
`nebulaDriftFollow`; a blast in it `nebulaFlash`, `nebulaFlashDecay`. A said look.

Real gas and dust: hot stars stand inside the clouds, and each lights what its light reaches. What to set for the
kinds a telescope shows:

| The nebula | Set over the defaults |
|---|---|
| Emission (Rosette, Carina): red gas, teal round its stars, dark lanes | `nebula` 1 |
| Reflection (the Pleiades): blue haze round cooler stars | `nebula` 1, `nebulaReach` 0, `nebulaScatter` 2.5, `nebulaDust` 5, `nebulaSize` 24, `nebulaLit` 1 |
| Dark before glowing gas (the Horsehead, the Eagle's pillars) | `nebula` 1, `nebulaDust` 15, `nebulaReach` 1.2, `nebulaSparseness` 0.35 |
| Dark before a field of stars (Barnard's) | `nebula` 0.5, `nebulaLit` 0, `nebulaDust` 20, `nebulaScatter` 0.3, `starsBrightness` 3, `starCell` 6, `starDensity` 0.5, `starsPlacement` 1, `starsPerCell` 3 |

- **Where a star stands decides the picture.** The lighting stars stand at fixed places of the sky, so the camera
  (`cameraYaw`, `cameraPitch`) or the drift brings a cloud behind the hole; a sweep of `cameraYaw` finds one.
- `nebulaSize` is an angle: a frame's long side is 90 degrees at `cameraZoom` 1. 10 is a field of small nebulae, 20 a
  few with their stars, 45 stands inside one. The far clouds look `nebulaDepth` times smaller.
- Dust dims the stars behind it: a frame that must keep its stars takes `nebulaDust` 1 or `nebulaSparseness` 0.7.
- `nebula` scales the light alone; its dust is all there from 0.25 up, so a fade below that takes the dust with it.
- A track on a number of the clouds, the gas or what lights them lays the sky's maps anew on every frame it moves
  (0.3 to 0.4 s of the card each); one on `nebula`, a colour, the drift or the camera lays none.
- On the live page a moved slider shows a blurred sky first, sharp some three seconds later. A film's frames and a
  still are always whole.
- The maps hold two pixels of a 1080p frame to a texel: past `cameraZoom` 2 the clouds are soft.
- It is bent by the lens like the stars, and turns rigidly with the camera; `nebulaDriftFollow` 1 keeps the drift the
  same way on the screen wherever the camera looks. 90 degrees off the drift the clouds circle a point.
