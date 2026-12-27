"""The Oort cloud of films/flat_galaxy, clip 7: places in space for the field ('points:', src/lib/shape_spec.ts), in units
of 10^16 metres, the Sun at the middle and the planets' plane across the third number.

  node scripts/pod.mjs run --pod shared --bare -- python3 films/flat_galaxy/oort.py films/flat_galaxy/oort.f32

Nobody has seen the cloud: this is what computations of its birth leave (Duncan, Quinn and Tremaine 1987; Dones and others
2004). The number of bodies in a volume falls as the distance to the power 3.5, from 3 000 to 100 000 astronomical units.
Inside some 10 000 it still remembers the planets' plane, and past 20 000 the passing stars and the Galaxy's tide have
turned its orbits every way. How flat the inner part is is made up within that."""
import sys

import numpy as np

AU = 1.496e11
UNIT = 1e16
PLACES = 40000
INNER, OUTER = 3e3, 1e5
rng = np.random.default_rng(7)

# n(r) ~ r^-3.5, so the count inside r goes as r^-0.5
u = rng.random(PLACES)
r = (INNER ** -0.5 + u * (OUTER ** -0.5 - INNER ** -0.5)) ** -2
way = rng.normal(size=(PLACES, 3))
round_share = np.clip((r - 6e3) / 1.4e4, 0, 1)
way[:, 2] *= 0.22 + 0.78 * round_share
way /= np.linalg.norm(way, axis=1)[:, None]
(way * r[:, None] * AU / UNIT).astype('<f4').tofile(sys.argv[1])
print(PLACES, 'places; past 20 000 au:', int((r > 2e4).sum()))
