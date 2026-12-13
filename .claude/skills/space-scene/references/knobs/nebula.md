# The nebula

Keys: `nebula`; the clouds `nebulaScale`, `nebulaSparseness`, `nebulaEdge`, `nebulaWarp`, `nebulaContrast`,
`nebulaGrain`; the drift `nebulaDrift`, `nebulaDriftAngle`, `nebulaDriftFollow`; the noise `nebulaDetail`,
`nebulaLacunarity`, `nebulaRoughness`, `nebulaCurlSize`, `nebulaGrainSize`; the colours `nebulaColor`,
`nebulaColorDeep`, `nebulaPatch`, `nebulaPatchShare`, `nebulaPatchSoftness`, `nebulaColorCore`, `nebulaCore`,
`nebulaCoreFrom`.

- At the dust's values (`nebulaScale` = `dustScale`, `nebulaSparseness` = `dustThreshold`, the rest at their
  defaults) the nebula and a blast's dust (supernova.md) are the same clouds.
- At a low sparseness most of the sky is thick: raise `nebulaCoreFrom` with it, or the core colour washes over
  everything.
- `nebulaGrain` near 1 shows the square cells the noise is built on.
- The clouds are sized in pixels (`nebulaScale`), and so is the stars' grid (`starCell`): a sky is chosen at
  the film's own size, since a 720p tracer shows other clouds round the hole than the 1080p film does.
- It lies on the sky's sphere and turns rigidly with the camera; a dark background
  (`backgroundR`..`backgroundB`) deepens its gaps.
- Its drift runs through space: `nebulaDriftFollow` 1 keeps it the same way on the screen wherever the camera
  looks.
