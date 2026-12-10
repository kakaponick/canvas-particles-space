# The zoom

The camera's zoom redraws, it does not magnify.

- A zoom above 1 (the Zoom setting, times a blast's punch, `cameraKick`) is applied to the geometry: the particle and orbit vertex shaders draw at `u_zoom`, and the composite pass reads the layers through `u_layerZoom`, the zoom they were drawn at.
- Every edge and hairline in that pass is measured in `px`, the scene pixels under one screen pixel, so nothing softens or thickens with the zoom; a new shape there follows the same rule.
- A zoom below 1 is left to the composite pass.
- The camera pans by moving the point its zoom leaves in place (`zoomX`, `zoomY` in `advance`), kept inside the frame, with nothing new in any shader; whatever places things on the screen (captions, the sheet, `scene.holeShiftX`) reads that point.
- A stroke starts where the particle stood in the last frame's picture (`u_zoomFrom`), so a moving camera streaks the trails and a camera cut (a jump past `cameraCutZoom` or `cameraCutShift` in one frame) starts them afresh.
- The title sprite and a blast's dust still soften when magnified.
