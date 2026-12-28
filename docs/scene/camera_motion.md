# What a camera in motion sees

Speed Seen (`cameraOwnSpeed`): the share of the camera's own speed that its picture shows, 1 nature's and what the `Nature` preset has, 0 the default, since a film's camera move is a way of looking and no flight. `src/lib/camera_motion.ts` holds the law, `layMotion` of `scene.ts` lays its numbers. The camera that moves with the growth ([comoving_camera.md](comoving_camera.md)) and the one that falls ([falling_camera.md](falling_camera.md)) carry their motion in their own rays.

## The picture is turned once, where the composite reads a pixel

Light that a camera at rest sees from the direction n comes to one that goes at beta from n' (aberration), D times bluer and D^Beaming times brighter.

- **A pixel's direction is turned back to n first of all** (`main` of `composite_shader.ts`), before a ringing hole's field and the lens. The sky, the holes, the bodies' layers and the field's are then read there as the camera at rest has them, so what stands at one place of the sky stays together, whatever draws it.
- **So no program that draws matter knows of it.** `pictureLine` and `onPicture` (`behind_glsl.ts`) lay a hole's images alone, not the straight strokes, the lines or the sky, and stay the camera's at rest.
- **The layers are drawn through a lens as wide as the picture reaches** in that camera's measure: a zoom and a point it holds (`layMotionLens`), handed on as the zoom is ([zoom.md](zoom.md)). The step draws strokes as far past the picture's sides (`clipMargin`).
- **What is drawn over the finished picture is put where the law has it** (`motionLaid`): the sheet, its marks, the photons; a caption's hole and the pointer's too (`motionPlace`).
- **Edges and hairlines are measured in the pixels of the camera at rest** under one of the screen (`px`).

Reads: `u_cameraMotion`, the velocity along the camera's right, down and ahead in light's speed, then 1 / gamma, 0 for a camera seen at rest; `u_motionEye`, the picture's middle and the field's focal length.

Changes with it:

- A new layer the composite reads takes `layerPoint` of the turned pixel, and its light `motionLight`; a new light it draws itself takes `climbed`, or `u_cameraClimb + seenTone` in its shift.
- A new diagram over the finished picture takes `motionLaid`.
- A new body's pass draws by `BodyCamera`'s axis, which stands off the middle here.

Checked: `scripts/laws/motion.mjs`, against a photon's four-momentum carried by Lorentz's matrix: the composite's own text by the pixel, for the layer, the sky and a shadow's edge; that the lens holds the picture. The mirror row `cameraMotion`.

Gated: at 0 the pictures are the same bytes. What it costs: `docs/composite_cost.md`.

## Colour is given where a thing is coloured, light by the composite

The composite brightens a whole layer by D^Beaming. What has a heat, or turns by its shift, adds log2 D where its colour is made: a stroke's end (`motionTint`), a star's trace and a flow (`motionTone`), a star system's body, whole, a near star's gas with it (`motionBluer`, its light with it, so its layer is not brightened again), a neutron star's beams, by the ray (`beamsFragmentShaderSource`), the traced disc and the Horizon Grid in the composite. A palette's sky keeps its colour, as under the camera's climb ([light.md](light.md)).

## The speed is what carries the camera, over the light where it stands

- **What counts** is Auto Orbit, a film's keys of Orbit Angle, Elevation and the three moves (`layCameraPace` of `film_play.ts`, by the tracks' own curves, so a first frame, a cut and a seek have it too) and a flight round the Earth. A hand that turns the page's camera, the head, the roll and the sway do not.
- **It is counted by the observer the lens is taken by**, at rest beside the hole: over sqrt(1 - r_s / D) across the way to it, over 1 - r_s / D along it.
- **Round the Earth every speed is its true one**, kilometres a second over 299 792, the flight's and the viewer's: 2.6e-5 at a station's height. So is the speed of its row on its orbit; the scene's light is mostly slower there.
- **No camera is seen past 0.99 of light's speed**, though the scene's light, 1.2 short sides a second, lets one go faster.
- The page comes to a new pace in some tenths of a second (`PACE_LAG`), so the layers' lens does not jump under the trails.

Its simplifications, each with its facts and its yes, stand at the head of `src/lib/camera_motion.ts`: matter a quarter turn and more off the axis is not drawn, and the layers' texels are spread.

Checked: `scripts/laws/motion.mjs`, the speeds `advance` hands on.
