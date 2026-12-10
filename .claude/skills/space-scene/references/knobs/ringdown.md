# The ringdown: a struck horizon on its clock

`ringing` is the Ringdown Clock: seconds since the horizon was struck (0 is a quiet hole). The wave
it carries is drawn by the sheet (`gridSheet`, `gridWaveLift`). A said look: one still with `ringing` set.

| What it changes | Keys |
|---|---|
| The clock | `ringing` |
| The wobble: how far the shadow squashes, its pitch and its length × the hole's own | `ringdownAmplitude`, `ringdownPitch`, `ringdownLength` |
| How much the photon ring flickers with it | `ringFlicker` |

- The clock is a track like the blast's (`ringing` from 0 to 12 over 12 seconds, linear); in a script the word
  `ringdown` writes it. The wave leaves the hole when the clock starts and crosses the frame at the
  world's speed of light, 10 radii of the default hole in two thirds of a second, as a blast's light front
  at `lightCrossTime` 1 does, so the clock runs for as long as the wave should be seen.
- The pitch and length are multiples of what the struck hole itself does, so a bigger hole rings lower and
  longer by itself, and a spinning one in its own tones. Without spin the oval stands still and squashes one
  way and then the other. A spinning hole rings in five tones about its axis (`blackHoleSpin`, `spinTilt`,
  `spinAxis`): struck in its equator (the axis toward the camera, `spinTilt` 0, with Lone Ring Tilt 0)
  the oval turns with the hole as it fades, its tone turning with the spin ringing higher and longer than
  the one against it, which dies sooner; struck with the axis in the ring's plane it swings and turns by
  turns. A merger rings by its own clock, turning (companion.md).
- `ringdownAmplitude` ends at 0.1: the oval is drawn to first order, which holds to 1% of the radius there.
- A wave comes from something that moved: start the clock where a hole has just formed
  (`blackHoleFormed` reaching 1), and let a ripple in a film come from a pair closing in (companion.md).
- A hole alone rings in the plane `loneTilt` and `loneNode` set (companion.md).
- A calm film is told of the clock above 0: it wobbles the shadow and flickers the ring.
