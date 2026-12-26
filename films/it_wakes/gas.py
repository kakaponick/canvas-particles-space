"""The gas of clips 6 and 7 of films/it_wakes: places in space for the field ('points:', src/lib/shape_spec.ts: three 32-bit
floats a place, across, down, away, in the file's unit) and the light laid over them.

  node scripts/pod.mjs run --pod shared --bare -- python3 films/it_wakes/gas.py films/it_wakes/stream.f32

each file by itself, by its name.

bubbles.f32, in units of UNIT_BUBBLES kiloparsecs: the two Fermi bubbles, each a thin shell 8 kiloparsecs high that starts
at the Galaxy's middle, its gas drawn out in filaments along it and thinning upward. The shell is all there is: that its
rim is bright and its middle clear is what a shell looks like from outside. The Galaxy's axis lies along the third number.

stream.f32, in units of UNIT_STREAM kiloparsecs: the Magellanic Stream seen from the side, the Galaxy's middle at 0: from the
two Clouds, 55 kiloparsecs off, under the south pole and up the far side, out to 80. Two filaments wind round each other and
fray into clouds, wide and dense at the Clouds and thin at the tip (Nidever and others 2008, 2010). What it holds is made up
within those measures: a map gives the gas's place on the sky, and no distance.
stream_lit.webp: the same gas where the cone of radiation, 60 degrees wide and leaning 15 from the pole (Bland-Hawthorn and
others 2019), falls on it, in hydrogen's red. cone.webp: the cone, soft at its edges. Both SIDE kiloparsecs wide, the
Galaxy's middle in their middle.
"""
import sys

import numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter, map_coordinates

PLACES = 65536
UNIT_BUBBLES = 20
UNIT_STREAM = 200
SIDE = 240
PIXELS = 2400
LEAN = 15
HALF = 30
rng = np.random.default_rng(7)


def noise(shape, scales, falloff=0.55, seed=1):
    """A field of values about 0, one of width 1, summed over `scales` in cells"""
    r = np.random.default_rng(seed)
    total = np.zeros(shape, np.float32)
    share = 1.0
    for scale in scales:
        layer = gaussian_filter(r.standard_normal(shape).astype(np.float32), scale, mode='wrap')
        total += share * layer / layer.std()
        share *= falloff
    return total / total.std()


def smooth(u):
    u = np.clip(u, 0, 1)
    return u * u * (3 - 2 * u)


# Tries a place is picked out of
TRIES = 32


def evenly(across, down):
    """One in TRIES of the points of a square of side 1, evenly by where they lie: every TRIES-th along a Hilbert curve. Places
    drawn by chance alone clot, and the gas they stand for looks like grains"""
    side = 4096
    x = np.clip(across * side, 0, side - 1).astype(np.int64)
    y = np.clip(down * side, 0, side - 1).astype(np.int64)
    way = np.zeros(len(x), np.int64)
    half = side // 2
    while half > 0:
        right, low = (x & half) > 0, (y & half) > 0
        way += half * half * ((3 * right) ^ low)
        flip = ~low & right
        x, y = np.where(flip, side - 1 - x, x), np.where(flip, side - 1 - y, y)
        x, y = np.where(low, x, y), np.where(low, y, x)
        half //= 2
    return np.argsort(way, kind='stable')[TRIES // 2::TRIES]


# ---- The bubbles ----
HIGH = 8.0
WIDE = 3.5
S, T = 700, 1400
s = (np.arange(S) + 0.5) / S
# The outline: a narrow throat at the middle that opens fast, widest a little above half way, round on top
outline = s ** 0.52 * np.sqrt(np.clip(1 - s ** 2.7, 0, 1))
outline *= WIDE / outline.max()


def bubble(count, seed):
    fine = noise((S, T), [14, 7, 3.5, 1.8], 0.62, seed)
    # Drawn out along the shell: smoothed along its height, sharp across it
    drawn = gaussian_filter(noise((S, T), [44, 24, 11], 0.75, seed + 10), (70, 0), mode='wrap')
    # Leaning, so they run round it as they climb
    drawn = np.stack([np.roll(row, round(0.35 * at)) for at, row in enumerate(drawn)])
    drawn /= drawn.std()
    ridges = np.exp(-np.abs(drawn) * 4.2) * np.exp(0.3 * fine)
    # Round the top the ways along it meet: no filament there, or they would make a knot
    kept = 1 - smooth((s - 0.66) / 0.24)[:, None]
    ridges = ridges * kept + ridges.mean() * (1 - kept)
    patches = np.exp(0.7 * noise((S, T), [90, 45], 0.6, seed + 20))
    slope = np.hypot(np.gradient(outline, HIGH / S), 1)
    area = (outline * slope)[:, None]
    weight = area * (0.13 + ridges * 2.2) * patches * (np.exp(-1.25 * s) * (0.3 + 0.7 * smooth(s / 0.3)))[:, None]
    at, turn = np.unravel_index(rng.choice(S * T, count * TRIES, p=(weight / weight.sum()).ravel()), (S, T))
    z = (at + rng.random(count * TRIES)) / S
    around = (turn + rng.random(count * TRIES)) / T
    picked = evenly(around, z)
    at, turn, z, angle = at[picked], turn[picked], z[picked], 2 * np.pi * around[picked]
    wobble = noise((S, T), [110, 50, 22], 0.5, seed + 30)[at, turn]
    wobble *= np.sin(np.pi * z)
    radius = np.interp(z, s, outline) * (1 + 0.05 * wobble + 0.03 * rng.standard_normal(count) + 0.02 * rng.exponential(1, count) * (rng.random(count) < 0.3))
    # A little of the gas is inside, not on the shell
    inside = rng.random(count) < 0.1
    radius = np.where(inside, radius * np.sqrt(rng.random(count)), radius)
    height = HIGH * z * (1 + 0.03 * wobble)
    return np.stack([radius * np.cos(angle), radius * np.sin(angle), height], 1)


def bubbles():
    half = PLACES // 2
    north = bubble(half, 100)
    south = bubble(half, 200) * [1, 1, -1]
    both = np.concatenate([north, south]) / UNIT_BUBBLES
    return both[rng.permutation(len(both))]


# ---- The Stream ----
def line(t):
    """The middle of the Stream at a share t of its way: across and down in kiloparsecs"""
    angle = np.radians(-24 - 142 * t + 4 * np.sin(5.1 * t + 0.6))
    away = 56 + 25 * t ** 1.3 + 2.2 * np.sin(8.3 * t)
    return np.stack([away * np.cos(angle), -away * np.sin(angle)], -1), np.stack([np.cos(angle), -np.sin(angle)], -1)


GRID = 160
WARP = [noise((GRID, GRID, 24), [18, 9, 4.5, 2.2], 0.6, 300 + k) for k in range(3)]


def warped(places):
    """Torn: every place carried by one turbulent field, so what lay on a line lies on a frayed one"""
    where = [(places[:, 0] / SIDE + 0.5) * GRID, (places[:, 1] / SIDE + 0.5) * GRID, places[:, 2] / 3 + 12]
    return places + np.stack([map_coordinates(field, where, order=1, mode='wrap') for field in WARP], 1) * [2.1, 2.1, 2.1]


def stream(count, seed=11):
    r = np.random.default_rng(seed)
    layout = np.random.default_rng(5)

    def along(n, steep):
        u = r.random(n)
        return -np.log(1 - u * (1 - np.exp(-steep))) / steep

    def width(t):
        return 5.2 * (1 - t) ** 0.8 + 2.2

    kinds = r.choice(3, count, p=[0.4, 0.42, 0.18])
    t = np.empty(count)
    side = np.empty(count)
    depth = np.empty(count)
    # The two filaments, beaded
    n = int((kinds == 0).sum())
    beads = np.exp(1.0 * noise((4096, 2), [60, 25, 10], 0.8, 41))
    which = r.integers(0, 2, n)
    a = along(n * 6, 2.9)
    keep = r.random(n * 6) < beads[(a * 4095).astype(int), np.tile(which, 6)] / beads.max() * 2.2
    a = np.resize(a[keep], n)
    phase = 2 * np.pi * 1.7 * a + np.pi * which
    t[kinds == 0] = a
    side[kinds == 0] = width(a) * (0.62 * np.sin(phase) + 0.13 * r.standard_normal(n))
    depth[kinds == 0] = width(a) * (0.62 * np.cos(phase) + 0.13 * r.standard_normal(n))
    # Clouds torn off them, each with a tail away from the Clouds, a few large and many small
    n = int((kinds == 1).sum())
    CLOUDS = 420
    at = -np.log(1 - layout.random(CLOUDS) * (1 - np.exp(-1.5))) / 1.5
    size = 0.28 * (1 - layout.random(CLOUDS)) ** -0.62
    size = np.minimum(size, 2.6) * (1.1 - 0.6 * at)
    off = layout.standard_normal((CLOUDS, 2)) * width(at)[:, None] * 0.85
    # One in six stands far off the rest
    off *= np.where(layout.random(CLOUDS) < 0.17, 2.4, 1)[:, None]
    mass = size ** 1.9
    pick = r.choice(CLOUDS, n, p=mass / mass.sum())
    blob = r.standard_normal((n, 3)) * size[pick][:, None] * 0.5
    tail = r.exponential(1, n) * size[pick] * 0.9
    t[kinds == 1] = np.clip(at[pick] + (blob[:, 0] + tail) / 175, 0, 1.03)
    side[kinds == 1] = off[pick, 0] + blob[:, 1]
    depth[kinds == 1] = off[pick, 1] + blob[:, 2]
    # What lies thin between them
    n = int((kinds == 2).sum())
    a = along(n, 1.8)
    t[kinds == 2] = a
    side[kinds == 2] = width(a) * 0.75 * r.standard_normal(n)
    depth[kinds == 2] = width(a) * 0.75 * r.standard_normal(n)
    middle, out = line(t)
    places = warped(np.concatenate([middle + out * side[:, None], depth[:, None]], 1))
    # What runs ahead of the Clouds, over the disc's plane: the Leading Arm, a few torn clouds
    m = count // 45
    ARM = 110
    ahead = layout.random(ARM)
    where = np.radians(-20 + 66 * ahead + 6 * layout.standard_normal(ARM))
    away = 50 + 6 * layout.standard_normal(ARM)
    wide = 0.22 * (1 - layout.random(ARM)) ** -0.6
    wide = np.minimum(wide, 1.6)
    pick = r.choice(ARM, m, p=(lambda w: w / w.sum())((1.2 - ahead) * wide ** 1.8))
    arm = np.stack([away * np.cos(where), -away * np.sin(where), 3 * layout.standard_normal(ARM)], 1)[pick]
    places = np.concatenate([places, warped(arm + r.standard_normal((m, 3)) * [0.45, 1, 0.45] * wide[pick][:, None])])
    # The two Clouds at its head, the larger and the smaller
    n = count // 16
    for (x, y), wide, share in (((52, 17), 2.6, 0.7), ((56.5, 27), 1.5, 0.3)):
        m = int(n * share)
        cloud = r.standard_normal((m, 3)) * [wide, wide * 0.6, wide * 0.6]
        cloud += 0.6 * wide * np.tanh(r.standard_normal((m, 3)))
        places = np.concatenate([places, warped(cloud + [x, y, 0])])
    return places[r.permutation(len(places))[:count]]


def seen(places):
    """Of the Stream's places those that lie evenly from where clip 6 sees them, without the gas too thin to be drawn by them:
    a particle nothing overlaps is a dot"""
    at = np.clip((places[:, :2] / SIDE + 0.5) * PIXELS, 0, PIXELS - 1).astype(int)
    places = places[gaussian_filter(frame(places), 7)[at[:, 1], at[:, 0]] > 0.5]
    return places[evenly(places[:, 0] / SIDE + 0.5, places[:, 1] / SIDE + 0.5)]


def frame(places, value=None):
    """The places on a square of PIXELS, SIDE kiloparsecs wide"""
    at = (places[:, :2] / SIDE + 0.5) * PIXELS
    return np.histogram2d(at[:, 1], at[:, 0], bins=PIXELS, range=[[0, PIXELS]] * 2, weights=value)[0].astype(np.float32)


def grid():
    y, x = np.mgrid[0:PIXELS, 0:PIXELS].astype(np.float32)
    x = (x + 0.5) / PIXELS * SIDE - SIDE / 2
    y = (y + 0.5) / PIXELS * SIDE - SIDE / 2
    return x, y


def off_axis(x, y):
    """Degrees from the cone's axis, the nearer of its two ends"""
    lean = np.radians(LEAN)
    along = x * np.sin(lean) + y * np.cos(lean)
    across = x * np.cos(lean) - y * np.sin(lean)
    return np.degrees(np.arctan2(np.abs(across), np.abs(along)))


def save(path, colour, alpha):
    dither = np.random.default_rng(3).random(alpha.shape) - 0.5
    a = np.clip(alpha * 255 + dither, 0, 255).astype(np.uint8)
    Image.fromarray(np.dstack([np.clip(colour, 0, 255).astype(np.uint8), a]), 'RGBA').save(path, quality=92, alpha_quality=100, method=4)


def lit(path):
    gas = frame(stream(6_000_000))
    x, y = grid()
    glow = 0.5 * gaussian_filter(gas, 1.7) + 0.33 * gaussian_filter(gas, 6) + 0.17 * gaussian_filter(gas, 18)
    glow *= smooth((HALF + 7 - off_axis(x, y)) / 16) * (y > 0)
    light = 1 - np.exp(-1.25 * glow / np.percentile(glow[glow > glow.max() * 0.01], 94))
    hot = np.clip((light[..., None] - 0.35) / 0.65, 0, 1) ** 1.5
    colour = np.array([226, 38, 34]) * (1 - hot) + np.array([255, 158, 140]) * hot
    save(path, colour, 0.94 * light ** 0.8)


def cone(path):
    x, y = grid()
    r = np.hypot(x, y)
    off = off_axis(x, y)
    body = np.exp(-(off / (HALF * 0.9)) ** 5) * 0.8 + np.exp(-(off / (HALF * 0.5)) ** 2) * 0.25
    # Thin gas in its way, drawn out by the light: long along the ray, soft across it
    lean = np.arctan2(x, y)
    polar = gaussian_filter(noise((600, 1600), [24, 10], 0.6, 77), (40, 0), mode='wrap')
    rays = map_coordinates(polar / polar.std(), [r / SIDE * 1.4 * 600, (lean / (2 * np.pi) + 0.5) * 1600], order=1, mode='wrap')
    fall = 1 / (1 + (r / 26) ** 1.25) * smooth(r / 5) * (1 - smooth((r - 70) / 48))
    alpha = 0.62 * body * fall * (1 + 0.16 * rays)
    core = np.exp(-r / 14)[..., None]
    save(path, np.array([140, 205, 255]) * (1 - core) + np.array([225, 242, 255]) * core, alpha)


def places(path, them):
    them.astype('<f4').tofile(path)


MAKERS = {
    'bubbles.f32': lambda path: places(path, bubbles()),
    'stream.f32': lambda path: places(path, seen(stream(PLACES * TRIES)) / UNIT_STREAM),
    'stream_lit.webp': lit,
    'cone.webp': cone
}

if __name__ == '__main__':
    for path in sys.argv[1:]:
        MAKERS[path.split('/')[-1]](path)
