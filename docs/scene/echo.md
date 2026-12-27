# The blast's echo

A blast lights its dust as its light gets there, bent by the hole or the pair it stands by; the lens that bends it
is the scene's one lens (`docs/scene/lens.md`).

## A blast lights its dust when its light gets there

A blast's dust is a sheet square to the line of sight, Dust Depth radii from the blast toward the camera: where the dust lies is the scene's choice, and the light on it is nature's.

- **The grain a pixel shows** is where the pixel's ray meets the sheet (`echoGrain` in `src/lib/blast_echo.ts`): its place, its distance r from the blast, and tau, how much later than the blast's own light its light reaches the camera.
- **With straight light** (no hole, or the lens off) tau = |P| + |C - P| - |C|: the grains seen lit at one moment lie on an ellipsoid round the blast and the camera, the paraboloid R² = (ct)² + 2ctz of a far camera. The camera is the lens's (`cameraAt`), 28.9 r_s from the default hole, so dust in the blast's plane at the frame's edge is seen lit some 40% later than a flat front says.
- **The ray round what the blast stands by** is followed in the file of its case:
  - a lone hole, still or spinning, a planet, or a camera that moves with the growth: `docs/scene/echo_hole.md`;
  - a still pair, its march and its table of the blast's light: `docs/scene/echo_pair.md`;
  - a pair that moves or spins, light's pull, the camera's rays on a grid and the camera's clock: `docs/scene/echo_moving.md`;
  - where such a pair's holes stand at the light's own time, on its orbit, through its merger, its plane and spins precessing: `docs/scene/echo_clock.md`;
  - the blast's light over the dust's sheet round such a pair, the table's frame, its front, its search and its shots: `docs/scene/echo_sheet.md`;
  - such a pair heard far off, each hole from its retarded moment: `docs/scene/echo_retarded.md`;
  - a hole that outruns the blast's light: `docs/scene/echo_outrun.md`.
- **Both fronts are seen at the grain by its delay.** tau holds the grain's whole delay, its distance r included: the light front is seen at the grain while its radius is tau, and the matter front, which clears and lights the dust once it has run r, as it stood tau - r before the frame (`matterAgo` of `blast.ts`, written again in `composite_show.ts`): a flash's own while its radius is r + (Matter Speed)(tau - r), an exploding star's where its drawn shell stood.
- **The light a grain gets is the blast's as far out as the grain stands.** The front fades by Front Fade and the echo by Echo Fade over the front's run to r, and the matter's flare by the share of its reach spent at r, however late the camera sees the grain: dust behind the blast lights only once its light has come back past it, first as an Einstein ring of the dust straight behind the hole, as bright as the light that reached it.
- **It is a variant of the composite** (`BLAST_ECHO`, bit 4 of the variants beside the traced disc's and the neutron star's), drawn while `advance` says a grain on the frame may still be seen lit (`composite.echo`): the light the nearest grain got shows in 8 bits, and the front's seen run is short of the frame corner's grain (twice its distance, and what the holes' bend may add) plus what the echo holds after the front; or while the matter's flare may still be seen on a grain (the next point). Without the variant the light front, and round a pair the echo does not follow all the dust, is read on the lensed sky by its distance from the blast, with no delay.
- **The matter's flare holds the variant too**: while the flare on the nearest grain shows in 8 bits and its band, from Flare Place to the widths Flare Sharpness keeps lit, may still stand on a grain: one within the flare's reach and the corner grain's distance r is seen struck, the latest, by the front as it stood the corner's delay less r ago. Once no grain may be seen lit, the dust gives the frame no echo and no flare: the flat front would draw the flare in the blast's plane, seen at once, and at Echo Stays Lit 0 a slow front's flare jumped to the frame's middle (`films/dust_echo`; `scripts/laws/blast.mjs` holds it over a slow front before a star and behind it).
- **Clouds of some thickness** are Dust Volume's: a shell of dust marched along each ray (`docs/scene/supernova.md`, "The flash crosses a shell of dust as a ring"), and the sheet's echo gives way to it by its share.

Checked (`pnpm test`, `scripts/mirrors/rows.mjs`): `echoGrain` with straight light against the closed form, within 0.0000008 in a card's floats, at the inputs of `docs/scene/echo_hole.md`'s check.

Gated: the variant (`BLAST_ECHO`); what each case adds in it, under its file's `Gated:`.
