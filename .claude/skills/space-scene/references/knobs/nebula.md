# The nebula

| What | Keys |
|---|---|
| How bright (0 is off) | `nebula` |
| Its clouds: size, how much of the sky they fill, edges, curl, how much denser in the middle, grain | `nebulaScale`, `nebulaSparseness`, `nebulaEdge`, `nebulaWarp`, `nebulaContrast`, `nebulaGrain` |
| Their drift: speed and direction on the screen, and in 3D whether it follows the camera | `nebulaDrift`, `nebulaDriftAngle`, `nebulaDriftFollow` |
| The noise they are made of: how many layers, each how many times finer, with what share of the light of the one before; the curling noise's size and the grain's | `nebulaDetail`, `nebulaLacunarity`, `nebulaRoughness`, `nebulaCurlSize`, `nebulaGrainSize` |
| Its colours: main, the second in patches (size, share of the sky, softness), the core of the thickest cloud (how far, from what thickness) | `nebulaColor`, `nebulaColorDeep`, `nebulaPatch`, `nebulaPatchShare`, `nebulaPatchSoftness`, `nebulaColorCore`, `nebulaCore`, `nebulaCoreFrom` |

- Clouds of gas and dust behind the stars, bent and rippled like them. They are made as a blast's dust
  is (supernova.md) with numbers of their own: at the dust's values (`nebulaScale` = `dustScale`,
  `nebulaSparseness` = `dustThreshold`, the rest at its defaults) the two are the same clouds.
- `nebulaSparseness` low fills the sky with clouds and narrow dark gaps, high leaves a few wisps.
  `nebulaWarp` 0 leaves round blotches, 5 ribbons, 15 thin folded loops;
  `nebulaGrain` near 1 shows the square cells the noise is built on.
- At a low sparseness most of the sky is thick, so raise `nebulaCoreFrom` with it, or the core colour
  washes over everything.
- It adds light, so a dark background (`backgroundR`..`backgroundB`) deepens the gaps between the clouds.
- It lies on the sky's sphere and turns rigidly with the camera.
  Its drift runs through space: `nebulaDriftFollow` 1 keeps it the same way on the screen wherever the
  camera looks. A change of the drift or the follow along a track moves the clouds on from where they are.
- `nebulaDetail` 1 gives soft blobs and high values fine filaments, each layer more of the sky's work; a
  high `nebulaRoughness` makes those filaments ragged and bright. Detail fades its last layer in, so it
  moves smoothly along a track, and `nebulaSparseness` keeps its level at any count. `nebulaCurlSize`
  higher curls the clouds in tighter twists, and `nebulaWarp` sets how hard.
