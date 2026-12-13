# The camera that moves with the growth

In a growing space round a lone still hole the frame's camera moves with the growth (McVittie's comoving observer,
dR / dtau = H R), worked out in `src/lib/lens_trace.ts` and held by laws (F41 of `docs/physics_plan.md`, which keeps
what it leaves). A shrinking space, a spin, a pair, a planet and a neutron star keep the static camera
(`docs/scene/lens.md`).

## Its rays, sky and shadow

- `comovingRay`, `comovingSweep`, `comovingShadow`, `comovingCamera`, `comovingRing`: its rays, its sky at the
  growth's horizon, its shadow, r_s from Size's shadow and its Einstein ring.
- **In the frame** (`advance`): r_s from the shadow Size draws seen from the pivot's distance, "lighter" of Size's
  (0.523, 0.306, 0.117 and 0.0103 at Expansion 1.2, 3, 10 and 128 round the default hole), so the step's mass
  (`holeMass`, `s_lensMass`), its growth (H r_s / c of that r_s) and what the hole takes are that hole's, and the
  field grows at Expansion: `GROWN_MOST` holds precision alone there. The lens's camera stands where the scene's does,
  as many of the lighter r_s off.
- **The composite's lens** sweeps each pixel's ray by `comovingSweep`'s card text (`composite_lens.ts`): over the
  roots of the path of b', Carlson's R_F from the camera and from the horizon, the ray's fall left there from the
  orbit's equation, (u2 - h)(h - u1)(u3 - h) = (E / L)^2; below the photon sphere's b' four Gauss-Legendre points.
- **The field's images** (`imageShift` of `behind_glsl.ts`): the static ray of the image's b, solved in the lighter
  hole's r_s (`imageMass`), seen where the comoving camera sees that path (`comovingTan`, `comovingSeen`'s closed form
  and its slope by b). Its light's time is still Schwarzschild's along the ray and the place's past the step's
  third order (`step_retarded.ts`), and a ray past the comoving camera's cone, once it stands past the growth's
  horizon, is put off the picture: F41's section keeps both.

## It sees a place carried with the growth where the place stood when its light left

- `comovingImage`: the ray of its sky whose light passed where the place's comoving line stood when the light left
  it, the primary and the second image.
- The line is McVittie's comoving observer, dR / dt = g R s by McVittie's cosmic time t, whose clock it carries, so
  artanh(s) moves by g t / 2 (`comovingPast`); the place is named by where it stands on McVittie's slice of the
  camera's moment.
- The ray's path is Schwarzschild's of b' (`comovingRay`), and its light's McVittie time along it dt / dsigma = 1 /
  (u^2 b'^2 s (e s + g u' / u)), e = E / L, sigma the angle swept back from the camera (`comovingBack`): in
  McVittie's coordinates, -f dt^2 - 2 g R / s dt dR + dR^2 / s^2 + R^2 dphi^2, Kottler's E and L are held, and the
  time is finite through the growth's horizon.
- Past the growth's horizon light moves only away from the hole, so a camera standing past it sees each place where
  it stood nearer the hole. Round the default hole at Expansion 3, with r_s from the shadow, a place 20 r_s off and
  90 degrees round is seen 226.0 px from the hole's centre: its light left 6.2 r_s from the hole, 52.1 r_s / c
  before. The same place at rest would be seen 829.4 px off.
- A place whose comoving line, taken back, leaves the hole's horizon later than its light would have had to leave
  sends the camera no light: at Expansion 128 every place 26 r_s off or nearer.

## Checked

`scripts/laws/rays.mjs` (`pnpm test`):

- "A camera that moves with the growth ...": its rays, sky, shadow and a body at rest against Kottler's null
  geodesic followed from McVittie's comoving observer, at Expansion 1.2 to 128.
- "... sees a place carried with the growth where the light it sent from where it stood arrives": `comovingImage`
  against light followed finely in McVittie's own isotropic coordinates, where such a place stands still
  (Hamilton's equations of the null geodesic, nothing of `lens_trace.ts`). At Expansion 3 round the default hole
  the camera stands 94.4 r_s off and the growth's horizon 42.0: places 50.4 and 141.7 r_s off at 30, 90 and 150
  degrees, by both images, within 7.3e-8 px (the bar half a pixel).
