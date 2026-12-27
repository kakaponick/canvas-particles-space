"""The two clouds of films/flat_galaxy, clips 4 and 5: the same places and speeds at the start, in the same pull; the
particles of one collide, those of the other pass through each other. Places for the field ('points:',
src/lib/shape_spec.ts), one file a stage, particle n the same in every file (#ordered).

  node scripts/pod.mjs run --pod shared --bare --back films/flat_galaxy -- python3 films/flat_galaxy/clouds.py films/flat_galaxy

What it works out:
- The pull is a halo's, fixed and round: V0^2 r / (r^2 + CORE^2) toward the middle, a flat rotation curve. The clouds'
  own weight is left out, so no arms and no clumps form.
- A collision: two particles of one cell that come at each other lose BOUNCE's share of the speed they close at, along the
  line between them, so the pair keeps its momentum and its angular momentum about every point (Brahic 1977, for rings).
- Nothing tells the disc where to lie: its plane is the one of the angular momentum the cloud began with.

Units: the cloud's first radius 1, V0 1. Files: the spin's axis along the third number, the colliding cloud APART above
the middle and the other APART below, in units of the first radius. A stage is written in axes that turn with the
colliding cloud, so a particle's straight way between two stages is short; the film turns them back (Shape Turn) by
`turn` of stages.json, which also holds each stage's time, the clouds' flatness and their spin."""
import json
import sys

import numpy as np
from numba import njit

EACH = 32750
STEP = 0.004
END = 6.0
CORE = 0.3
SPIN = 0.55     # the turn at the start, radians a unit of time: the whole cloud as one body
STIR = 0.3      # the speeds at random, each way
BOUNCE = 0.25   # the share of the closing speed two particles part with
CELL = 0.026
TRIES = 1.0     # of a cell's particles, the pairs looked at each step
APART = 1.65
STAGES = 22


@njit(cache=False)
def pull(p, a):
    for i in range(len(p)):
        k = -1.0 / (p[i, 0] ** 2 + p[i, 1] ** 2 + p[i, 2] ** 2 + CORE ** 2)
        for d in range(3):
            a[i, d] = k * p[i, d]


@njit(cache=False)
def seed(n):
    np.random.seed(n)


@njit(cache=False)
def collide(p, v, order, first, last):
    """Pairs drawn at random within each cell; returns how many collided"""
    met = 0
    for c in range(len(first)):
        n = last[c] - first[c]
        if n < 2:
            continue
        for _ in range(int(TRIES * n + np.random.random())):
            i = order[first[c] + np.random.randint(n)]
            j = order[first[c] + np.random.randint(n)]
            if i == j:
                continue
            d0, d1, d2 = p[i, 0] - p[j, 0], p[i, 1] - p[j, 1], p[i, 2] - p[j, 2]
            far = d0 * d0 + d1 * d1 + d2 * d2
            if far < 1e-14:
                continue
            closing = (v[i, 0] - v[j, 0]) * d0 + (v[i, 1] - v[j, 1]) * d1 + (v[i, 2] - v[j, 2]) * d2
            if closing >= 0:
                continue
            k = -(1 + BOUNCE) / 2 * closing / far
            v[i, 0] += k * d0
            v[i, 1] += k * d1
            v[i, 2] += k * d2
            v[j, 0] -= k * d0
            v[j, 1] -= k * d1
            v[j, 2] -= k * d2
            met += 1
    return met


def cells(p, shift):
    q = np.floor((p + 4 + shift) / CELL).astype(np.int64)
    key = (q[:, 0] * 1024 + q[:, 1]) * 1024 + q[:, 2]
    order = np.argsort(key, kind='stable')
    edge = np.flatnonzero(np.diff(key[order])) + 1
    return order, np.concatenate(([0], edge)), np.concatenate((edge, [len(p)]))


def start():
    rng = np.random.default_rng(11)
    way = rng.normal(size=(EACH, 3))
    p = way / np.linalg.norm(way, axis=1)[:, None] * rng.random((EACH, 1)) ** (1 / 3)
    v = rng.normal(size=p.shape) * STIR
    v += np.column_stack([-p[:, 1], p[:, 0], np.zeros(EACH)]) * SPIN
    return p - p.mean(0), v - v.mean(0)


def run(gas):
    p, v = start()
    a = np.zeros_like(p)
    seed(5)
    rng = np.random.default_rng(5)
    pull(p, a)
    kept, met = [p.copy()], 0
    for _ in range(round(END / STEP)):
        v += a * STEP / 2
        p += v * STEP
        pull(p, a)
        v += a * STEP / 2
        if gas:
            # The cells stand elsewhere at every step: fixed ones gather the matter into sheets and rings of their own
            met += collide(p, v, *cells(p, rng.random(3) * CELL))
        kept.append(p.copy())
    spin = np.cross(p, v).sum(0)
    return np.array(kept), met / EACH, spin


def turned(p, angle):
    c, s = np.cos(angle), np.sin(angle)
    return np.stack([c * p[..., 0] - s * p[..., 1], s * p[..., 0] + c * p[..., 1], p[..., 2]], -1)


def shape(p):
    """Half the matter's distance from the middle, and its height over its width"""
    r = np.linalg.norm(p, axis=1)
    return float(np.median(r)), float(np.median(np.abs(p[:, 2])) / np.median(np.abs(p[:, :2])))


def main():
    out = sys.argv[1]
    (gas, met, gas_spin), (free, _, free_spin) = run(True), run(False)
    p, v = start()
    began = np.cross(p, v).sum(0)
    print('collisions a particle', round(met, 1), '; spin kept: colliding', np.round(gas_spin / began[2], 4), 'free', np.round(free_spin / began[2], 4))
    # The angle the colliding cloud has turned by: the median particle's, step by step
    at = np.arctan2(gas[..., 1], gas[..., 0])
    by = np.concatenate(([0], np.cumsum(np.median((np.diff(at, axis=0) + np.pi) % (2 * np.pi) - np.pi, axis=1))))
    # Stages closer together where the particles move faster in the axes that turn
    gas_t, free_t = turned(gas, -by[:, None]), turned(free, -by[:, None])
    pace = [np.percentile(np.linalg.norm(np.diff(one, axis=0), axis=2), 75, axis=1) for one in (gas_t, free_t)]
    way = np.concatenate(([0], np.cumsum(np.maximum(*pace) + 0.0012)))
    steps = np.unique(np.searchsorted(way, np.linspace(0, way[-1], STAGES)).clip(0, len(way) - 1))
    stages = []
    lift = np.array([0, 0, APART])
    for k, n in enumerate(steps):
        # The third number runs away from the viewer; the film's camera looks from below it, so "above" is less
        both = np.concatenate([gas_t[n] - lift, free_t[n] + lift]).astype('<f4')
        both.tofile(f'{out}/cloud{k}.f32')
        stages.append({'t': round(float(n * STEP), 3), 'turn': round(float(np.degrees(by[n])), 2), 'gas': [round(x, 3) for x in shape(gas[n])], 'free': [round(x, 3) for x in shape(free[n])]})
        # How far off its true way the straight one between two stages runs, at worst for nine particles in ten
        if k:
            mid = (steps[k - 1] + n) // 2
            for name, one in (('gas', gas_t), ('free', free_t)):
                miss = np.linalg.norm(one[mid] - (one[steps[k - 1]] + one[n]) / 2, axis=1)
                stages[-1][name + '_off'] = round(float(np.percentile(miss, 90)), 3)
        print(k, stages[-1])
    with open(f'{out}/stages.json', 'w') as file:
        json.dump(stages, file)
    look(gas, free, steps)


def look(gas, free, steps):
    """scratch/clouds.png: both clouds from the side and from above at eight of the stages"""
    from PIL import Image
    size = 230
    chosen = steps[np.linspace(0, len(steps) - 1, 8).astype(int)]
    sheet = np.zeros((4 * size, 8 * size))
    for row, (one, axis) in enumerate(((gas, 2), (gas, 1), (free, 2), (free, 1))):
        for k, n in enumerate(chosen):
            x = ((one[n][:, 0] / 1.3 + 1) * size / 2).astype(int)
            y = ((one[n][:, axis] / 1.3 + 1) * size / 2).astype(int)
            ok = (x >= 0) & (y >= 0) & (x < size) & (y < size)
            np.add.at(sheet, (row * size + y[ok], k * size + x[ok]), 1)
    Image.fromarray((255 * (1 - np.exp(-sheet * 0.5))).astype('uint8')).save('scratch/clouds.png')


main()
