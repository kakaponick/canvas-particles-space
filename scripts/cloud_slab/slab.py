# The light a cloud's plane slab throws back, followed photon by photon: the reference scripts/laws/clouds.mjs holds the closed form of
# src/lib/globe_clouds_light.ts to.
#
#   python3 scripts/cloud_slab/slab.py <out.json> [photons a case, 2000000] [the first case] [the last one]
#
# A slab of optical thickness t, without end sideways, over black, lit by a sun h degrees over it. A droplet takes no visible light and
# throws it on by Mie's own law at 550 nanometres, summed over a cloud's spread of droplets: REACH microns their effective radius,
# SPREAD their effective variance (Hansen's gamma distribution). A case is written as it ends: a run cut short keeps its cases, and
# one told its first and last case does those alone.
import json
import math
import sys

import numpy as np
from numba import njit, prange

THICK = [1, 1.5, 2, 3, 5, 8, 12, 20, 35, 60, 100]
SUNS = [2, 4, 7, 12, 20, 30, 45, 60, 75, 88]
REACH = 10.0
SPREAD = 0.1
MICRON = 0.55
WATER = 1.333
UPS = 10
TURNS = 12


@njit
def thrown(x, mu):
    # The light a ball of water, x = 2 pi r / wavelength round, throws at each cosine (Bohren and Huffman 1983)
    last = int(x + 4 * x ** (1 / 3) + 2) + 1
    y = WATER * x
    down = np.zeros(int(max(last, y) + 16) + 1)
    for n in range(len(down) - 1, 0, -1):
        down[n - 1] = n / y - 1 / (down[n] + n / y)
    one = np.zeros(len(mu), np.complex128)
    two = np.zeros(len(mu), np.complex128)
    p0, p1, c0, c1 = math.cos(x), math.sin(x), -math.sin(x), math.cos(x)
    before, now = np.zeros(len(mu)), np.ones(len(mu))
    for n in range(1, last + 1):
        p, c = (2 * n - 1) * p1 / x - p0, (2 * n - 1) * c1 / x - c0
        d = down[n] / WATER + n / x
        a = (d * p - p1) / (d * complex(p, -c) - complex(p1, -c1))
        d = WATER * down[n] + n / x
        b = (d * p - p1) / (d * complex(p, -c) - complex(p1, -c1))
        turned = n * mu * now - (n + 1) * before
        share = (2 * n + 1) / (n * (n + 1))
        one += share * (a * now + b * turned)
        two += share * (a * turned + b * now)
        before, now = now, ((2 * n + 1) * mu * now - (n + 1) * before) / n
        p0, p1, c0, c1 = p1, p, c1, c
    return np.abs(one) ** 2 + np.abs(two) ** 2


@njit(parallel=True)
def cloud_throws(radii, share, mu):
    rows = np.zeros((len(radii), len(mu)))
    for i in prange(len(radii)):
        rows[i] = share[i] * thrown(2 * math.pi / MICRON * radii[i], mu)
    return rows


def droplets():
    # The angles, finest in the forward peak, and the light thrown at each, a unit over the whole sphere
    angle = np.concatenate([np.linspace(0, 5, 2500), np.linspace(5, 180, 5000)[1:]]) * math.pi / 180
    radii = np.linspace(0.5, 3.2 * REACH, 1500)
    share = radii ** ((1 - 3 * SPREAD) / SPREAD) * np.exp(-radii / (REACH * SPREAD))
    light = cloud_throws(radii, share / share.max(), np.cos(angle)).sum(0)
    return angle, light / (2 * math.pi * np.trapezoid(light * np.sin(angle), angle))


def thrown_table(angle, light, size=400001):
    # The angle for each share of the light
    fine = np.concatenate([np.linspace(0, 5, 200001), np.linspace(5, 180, 400001)[1:]]) * math.pi / 180
    p = np.interp(fine, angle, light) * np.sin(fine)
    whole = np.concatenate([[0], np.cumsum((p[1:] + p[:-1]) / 2 * np.diff(fine))])
    return np.interp(np.linspace(0, 1, size), whole / whole[-1], fine)


@njit(parallel=True)
def slab(thick, sun, photons, table, seed):
    CHUNKS = 256
    back = np.zeros((CHUNKS, UPS, TURNS))
    through = np.zeros((CHUNKS, UPS, TURNS))
    counts = np.zeros((CHUNKS, 3))
    each = photons // CHUNKS
    for chunk in prange(CHUNKS):
        np.random.seed(seed * 1000 + chunk)
        for _ in range(each):
            z = 0.0
            x, y, w = math.sqrt(1 - sun * sun), 0.0, sun
            throws = 0
            while True:
                z += w * -math.log(1.0 - np.random.random())
                if z < 0 or z > thick:
                    break
                throws += 1
                at = np.random.random() * (len(table) - 1)
                k = min(int(at), len(table) - 2)
                bent = table[k] + (at - k) * (table[k + 1] - table[k])
                c, f = math.cos(bent), math.sin(bent)
                turn = 2 * math.pi * np.random.random()
                ct, st = math.cos(turn), math.sin(turn)
                side = math.sqrt(max(1 - w * w, 0.0))
                if side < 1e-6:
                    x, y, w = f * ct, f * st, c * (1.0 if w > 0 else -1.0)
                else:
                    x, y, w = (f * (x * w * ct - y * st) / side + x * c, f * (y * w * ct + x * st) / side + y * c, -f * ct * side + w * c)
                n = math.sqrt(x * x + y * y + w * w)
                x, y, w = x / n, y / n, w / n
            up = min(int(abs(w) * UPS), UPS - 1)
            turned = min(int(abs(math.atan2(y, x)) / math.pi * TURNS), TURNS - 1)
            if z < 0:
                back[chunk, up, turned] += 1
                counts[chunk, 0] += 1
            elif throws == 0:
                counts[chunk, 1] += 1
            else:
                through[chunk, up, turned] += 1
                counts[chunk, 2] += 1
    return back.sum(0), through.sum(0), counts.sum(0), each * CHUNKS


def main():
    out = sys.argv[1]
    photons = int(sys.argv[2]) if len(sys.argv) > 2 else 2000000
    cases = [(t, h) for t in THICK for h in SUNS]
    first = int(sys.argv[3]) if len(sys.argv) > 3 else 0
    last = int(sys.argv[4]) if len(sys.argv) > 4 else len(cases) - 1
    angle, light = droplets()
    table = thrown_table(angle, light)
    onward = 2 * math.pi * float(np.trapezoid(light * np.sin(angle) * np.cos(angle), angle))
    told = sorted({0, 0.5, 1, 1.5, 2, 3, 4, 5, 7, 10, 15, 132, 134, 136, 138, 139, 141, 142, 143, 144, 146, 148, 152, 176, 177, 178, 179, 180, *range(20, 180, 5)})
    done = {'onward': onward, 'throws': [[a, float(np.interp(math.radians(a), angle, light))] for a in told], 'cases': []}
    print('onward', onward, flush=True)
    for i in range(first, last + 1):
        t, h = cases[i]
        sun = math.sin(math.radians(h))
        back, through, counts, whole = slab(float(t), sun, photons, table, i + 1)
        # A bin's light as a matte surface's: pi L / (the sunlight on a level metre)
        solid = 2.0 / UPS * math.pi / TURNS
        middle = (np.arange(UPS) + 0.5) / UPS
        lit = lambda bins: (bins / whole * math.pi / (solid * middle[:, None])).round(5).tolist()
        done['cases'].append({'thick': t, 'sun': h, 'back': counts[0] / whole, 'straight': counts[1] / whole, 'through': counts[2] / whole, 'lit': lit(back), 'under': lit(through)})
        print(t, h, counts / whole, flush=True)
        json.dump(done, open(out, 'w'))


main()
