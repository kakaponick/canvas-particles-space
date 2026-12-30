# The zoom

The camera's zoom redraws, it does not magnify.

- A zoom above 1 (Zoom times a blast's punch, `cameraKick`) is applied to the geometry: the particle and orbit vertex shaders draw at `u_zoom`, and the composite reads the layers through `u_layerZoom`, the zoom they were drawn at.
- Every edge and hairline of the composite is measured in `px`, the scene pixels under one screen pixel, so nothing softens or thickens with the zoom; a new shape there keeps the rule.
- A zoom below 1 is left to the composite. A camera in motion has the layers drawn at a zoom and about a point of its own, below 1 too ([camera_motion.md](camera_motion.md)).
- Over the Earth it holds the picture's middle, as the Earth's lens does (`layLook` of `scene.ts`), and the hand is told that same point (`Zoomed`'s `centreX`).
- The camera pans by moving the point its zoom leaves in place (`zoomX`, `zoomY` in `advance`), kept inside the frame, with nothing new in any shader; whatever places things on the screen (captions, the sheet, the page's pointer through `scene.seeHole`) reads that point.
- The page's hand on the zoom (`camera_hand.ts`) reads where the frame laid it (`scene.seeZoom`): a wheel or two fingers hold a point of the picture under the pointer by moving that fixed point, as far as the frame lets it, and a wheel's zoom is eased frame by frame under `cameraCutZoom`'s jump.
- A stroke starts where the particle stood in the last frame's picture (`u_zoomFrom`), so a moving camera streaks the trails, and a cut (a jump past `cameraCutZoom` or `cameraCutShift` in a frame) starts them afresh. With Camera Trails off a moving zoom streaks nothing (light.md, "A trail without the camera's motion is drawn anew").
- The title sprite and a blast's dust still soften when magnified.
