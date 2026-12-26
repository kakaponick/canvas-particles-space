"""The dive of films/sponge into the sponge: one body that stands still while the camera comes nearer, 27 times in all.

The field is 65 500 particles, one to a place, and a place in the frame never moves. The camera's way is cut into STAGES
stages, and stage<k>.f32 says where every particle stands at the end of the k-th: the film moves Shape Morph from one file
to the next, and at Stagger 1 each particle goes over at a moment of its own (shapeMine, src/lib/step_claim.ts), which
`moments` works out as the step does. So who may go when is known here. A particle whose moment has come goes only if
its place has left the frame or a wall has come before it, to the emptiest spot of what the camera then sees; any other
has the same place in both files. The files are in the particles' order ('points:<file>#ordered').

The sponge is cut to 8 steps throughout and lit by rules that know no zoom, so nothing on it changes as it nears.

usage: python films/sponge/dive.py films/sponge [--look <folder>]   (--look draws what the film shows, stage by stage)"""
import argparse
import os
from concurrent.futures import ProcessPoolExecutor

import numpy as np

from places import AWAY, DIVE, LIGHT, PITCH, SIZE, YAW, turn

COUNT = 65500                # the particles, and the places of a file: the most Count takes in a table of 65 536
STAGES = 9
ZOOM = 27.0                  # how much nearer the dive ends, the same as the clip's
STEPS = 36                   # the moments of a stage the frame is looked at
DEPTH = 8                    # the steps of the cut
LOOK = np.radians(9.0)       # the camera's head is turned down by this much (cameraLookPitch)
HALF = (0.5 * 1080 / 1920 / SIZE, 0.5 / SIZE)  # half the frame, in sides of the cube at the point the camera nears
CELL = 0.0085                # a cell of the picture the places are chosen on, in the same unit
FINE = 0.003                 # and of the first, which takes every particle at once
TURNED = turn(YAW, PITCH)
MIDDLE = np.array(DIVE)


def moments():
    """The share of a morph at which each particle goes over at Stagger 1: shapeMine's `drawn`, in 32-bit words."""
    mask = 0xffffffff
    word = (np.arange(COUNT, dtype=np.uint64) * 2146121005 + 2221713035) & mask
    word = (((word >> ((word >> np.uint64(28)) + np.uint64(4))) ^ word) * 277803737) & mask
    word = (word >> np.uint64(22)) ^ word
    return (word >> np.uint64(8)).astype(float) / 2 ** 24


def meet(start, way):
    """Where rays first meet the sponge, start and place in the cube's axes (0 to 1): hit, how far, the axis of the wall,
    and the step whose hole the ray came through (0 from outside). A hole is crossed whole, whatever its size."""
    safe = np.where(np.abs(way) < 1e-12, 1e-12, way)
    t0, t1 = -start / safe, (1 - start) / safe
    near = np.minimum(t0, t1)
    t, leave = np.maximum(near.max(1), 0), np.maximum(t0, t1).min(1)
    wall = near.argmax(1)
    through = np.zeros(len(start), int)
    hit = np.zeros(len(start), bool)
    live = np.flatnonzero(leave > t)
    for _ in range(400):
        if len(live) == 0:
            break
        o, d = start[live], safe[live]
        p = o + d * (t[live] + 1e-9)[:, None]
        inside = ((p > 0) & (p < 1)).all(1)
        live, o, d, p = live[inside], o[inside], d[inside], p[inside]
        hole = np.zeros(len(live), int)
        for m in range(1, DEPTH + 1):
            middle = (np.floor(p * 3 ** m).astype(np.int64) % 3 == 1).sum(1) >= 2
            hole = np.where((hole == 0) & middle, m, hole)
        hit[live[hole == 0]] = True
        out = hole > 0
        live, o, d, p, hole = live[out], o[out], d[out], p[out], hole[out]
        grid = (3.0 ** hole)[:, None]
        times = ((np.floor(p * grid) + (d > 0)) / grid - o) / d
        k = times.argmin(1)
        t[live], wall[live], through[live] = times[np.arange(len(live)), k], k, hole
    return hit, t, wall, through


def tone(place, wall, through):
    """The light on a wall: its side's, less the deeper it lies counted in its hole's own width, and the edges of the cubes
    of every step drawn as thick as they are large."""
    under = np.minimum(place, 1 - place).min(1)
    light = np.choose(wall, [LIGHT['right'], LIGHT['top'], LIGHT['left']])
    light = light * np.where(through == 0, 1, np.exp(-0.8 * np.minimum(under * 3.0 ** through, 4)))
    edge = np.zeros(len(place), bool)
    for m in range(1, DEPTH):
        off = np.abs(place * 3 ** m - np.round(place * 3 ** m))
        off[np.arange(len(place)), wall] = 1
        edge |= off.min(1) < 0.012
    return np.where(edge, np.minimum(1, light * 1.9 + 0.08), light)


def camera(zoom):
    """Where the camera stands in the cube's axes, `zoom` times nearer the point than at first."""
    return MIDDLE - np.array([0, 0, AWAY / zoom]) @ TURNED


def onto(place, zoom):
    """Where the frame shows places given from the point the camera nears, in sides of the cube at first."""
    v = place @ TURNED.T * zoom + np.array([0, 0, AWAY])
    down = v[:, 1] * np.cos(LOOK) - v[:, 2] * np.sin(LOOK)
    far = v[:, 1] * np.sin(LOOK) + v[:, 2] * np.cos(LOOK)
    return AWAY * v[:, 0] / far, AWAY * down / far


def picture(zoom, cell=CELL):
    """What the frame shows: the light of each of its cells and the place seen there, from the point the camera nears."""
    wide, high = int(2 * HALF[0] / cell) + 8, int(2 * HALF[1] / cell) + 8
    x, y = np.meshgrid((np.arange(wide) + 0.5 - wide / 2) * cell, (np.arange(high) + 0.5 - high / 2) * cell)
    # A cell is looked at off its middle, so no line of the grid is left in what is chosen on it
    jitter = np.random.default_rng(int(zoom * 1000)).random((2, high, wide)) - 0.5
    x, y = x + jitter[0] * cell, y + jitter[1] * cell
    way = np.stack([x.ravel(), (y * np.cos(LOOK) + AWAY * np.sin(LOOK)).ravel(), (AWAY * np.cos(LOOK) - y * np.sin(LOOK)).ravel()], 1)
    way = way / np.linalg.norm(way, axis=1)[:, None] @ TURNED
    start = np.broadcast_to(camera(zoom), way.shape)
    hit, t, wall, through = meet(start, way)
    light, place = np.zeros(len(way)), np.zeros(way.shape)
    at = start[hit] + way[hit] * t[hit][:, None]
    light[hit], place[hit] = tone(at, wall[hit], through[hit]), at - MIDDLE
    return light.reshape(high, wide), place.reshape(high, wide, 3).astype(np.float64)


def shown(place, zoom, margin=1.02):
    x, y = onto(place, zoom)
    return (np.abs(x) < HALF[0] * margin) & (np.abs(y) < HALF[1] * margin)


def behind(place, zoom):
    """Whether a wall stands between the camera and each place."""
    way = place + MIDDLE - camera(zoom)
    far = np.linalg.norm(way, axis=1)
    hit, t, _, _ = meet(np.broadcast_to(camera(zoom), way.shape).copy(), way / far[:, None])
    return hit & (t < far * (1 - 0.004))


class Spread:
    """How closely the frame is filled, and the emptiest spots of it."""

    def __init__(self, shape, cell=CELL):
        self.shape, self.cell = shape, cell
        fy, fx = np.fft.fftfreq(shape[0])[:, None], np.fft.rfftfreq(shape[1])[None]
        self.blur = [np.exp(-2 * (np.pi * wide) ** 2 * (fy ** 2 + fx ** 2)) for wide in (1.3, 3.5)]
        self.noise = np.random.default_rng(11)

    def smooth(self, field, k):
        return np.fft.irfft2(np.fft.rfft2(field) * self.blur[k], self.shape)

    def counted(self, x, y):
        high, wide = self.shape
        i, j = np.floor(x / self.cell + wide / 2).astype(int), np.floor(y / self.cell + high / 2).astype(int)
        ok = (i >= 0) & (j >= 0) & (i < wide) & (j < high)
        return np.bincount(j[ok] * wide + i[ok], minlength=high * wide).reshape(self.shape).astype(float)

    def emptiest(self, want, there, most):
        """The cells, at most `most`, that take what is wanted of dots a cell, what is there counted in."""
        chosen = []
        left = min(most, int(max(0, (want - there).clip(-1, None).sum())))
        there = there.copy()
        while left > 0:
            lack = self.smooth(want, 0) - self.smooth(there, 0) + 0.5 * (self.smooth(want, 1) - self.smooth(there, 1))
            lack = lack * (1 + 0.1 * self.noise.random(self.shape))
            lack[(want <= 0) | (there > 0)] = -1
            peak = lack.copy()
            for dy in (-2, -1, 0, 1, 2):
                for dx in (-2, -1, 0, 1, 2):
                    if dx or dy:
                        peak = np.maximum(peak, np.roll(lack, (dy, dx), (0, 1)))
            cells = np.flatnonzero((lack >= peak) & (lack > 0))
            if len(cells) == 0:
                break
            cells = cells[np.argsort(-lack.ravel()[cells])][:min(left, max(200, len(cells) // 3))]
            there.ravel()[cells] += 1
            chosen.append(cells)
            left -= len(cells)
        return np.concatenate(chosen) if chosen else np.zeros(0, int)


def dive(tell=print):
    zooms = [ZOOM ** ((k + (j + 0.5) / STEPS) / STAGES) for k in range(STAGES) for j in range(STEPS)]
    with ProcessPoolExecutor(min(8, max(1, (os.cpu_count() or 2) // 2))) as pool:
        whole = pool.submit(picture, 1.0, FINE)
        seen = list(pool.map(picture, zooms, chunksize=4))
        whole = whole.result()
    spread = Spread(seen[0][0].shape)
    # The frame holds as many dots as a stage can replace: of all the particles those in it, and as many more as leave it
    # while it grows by one stage
    want = lambda light: light * (0.97 * COUNT / (1 + 2 * np.log(ZOOM) / STAGES) / light.sum())
    rng = np.random.default_rng(5)
    light, spot = whole
    cells = Spread(light.shape, FINE).emptiest(light * (1.02 * COUNT / light.sum()), np.zeros(light.shape), COUNT)
    if len(cells) < COUNT:
        raise SystemExit(f'the first picture took {len(cells)} of {COUNT}: a finer FINE')
    place = spot.reshape(-1, 3)[cells][rng.permutation(COUNT)]
    files = [place.copy()]
    stands = []
    moment = moments()
    for k in range(STAGES):
        # The morph runs to the next file and back in turn, so every other stage the last to go over go first
        when = moment if k % 2 == 0 else 1 - moment
        gone = 0
        for j in range(STEPS):
            begins, zoom = ZOOM ** ((k + j / STEPS) / STAGES), zooms[k * STEPS + j]
            light, spot = seen[k * STEPS + j]
            turn_ = np.flatnonzero((when >= j / STEPS) & (when < (j + 1) / STEPS))
            on = shown(place[turn_], begins)
            hidden = np.zeros(len(turn_), bool)
            if on.any():
                hidden[on] = behind(place[turn_[on]], begins)
            free = turn_[~on | hidden]
            stays = np.ones(COUNT, bool)
            stays[free] = False
            there = spread.counted(*onto(place[stays], zoom))
            cells = spread.emptiest(want(light), there, len(free))
            stands.append(np.log(light.sum() / (there.sum() + len(cells))))
            goes = rng.permutation(free)[:len(cells)]
            place[goes] = spot.reshape(-1, 3)[cells]
            gone += len(goes)
        files.append(place.copy())
        tell(f'stage {k + 1}: {gone} went over, {shown(place, zoom, 1).sum()} in the frame of {want(light).sum():.0f} wanted')
    # What a dot stands for as the dive goes on: the clip gives each as much more light (THINNER in clips/05_dive.js)
    way = np.log(zooms)
    c, b, a, _ = np.polyfit(way, np.array(stands), 3)
    tell(f'a dot stands for exp({a:.4f} w + {b:.4f} w^2 + {c:.4f} w^3) as much at the zoom exp(w): {np.exp(np.polyval([c, b, a, 0], way[::STEPS])).round(2)}')
    return files


def draw(files, folder):
    """What the frame shows at each quarter of a stage, each particle at the place it has by then."""
    from PIL import Image
    os.makedirs(folder, exist_ok=True)
    moment = moments()
    strip = []
    for step in range(0, 4 * STAGES, 3):
        k, part = divmod(step / 4, 1)
        k = int(k)
        when = moment if k % 2 == 0 else 1 - moment
        x, y = onto(np.where((when < part)[:, None], files[k + 1], files[k]), ZOOM ** ((k + part) / STAGES))
        scale = 360 / HALF[0] / 2
        i, j = (x * scale + 180).astype(int), (y * scale + 320).astype(int)
        ok = (i >= 0) & (j >= 0) & (i < 360) & (j < 640)
        strip.append(1 - np.exp(-0.9 * np.bincount(j[ok] * 360 + i[ok], minlength=360 * 640).reshape(640, 360)))
    rows = [np.concatenate(strip[i:i + 6], 1) for i in range(0, len(strip) // 6 * 6, 6)]
    Image.fromarray((np.concatenate(rows)[..., None] * np.array([150, 200, 255])).astype('uint8')).save(os.path.join(folder, 'dive.png'))


if __name__ == '__main__':
    asked = argparse.ArgumentParser()
    asked.add_argument('out')
    asked.add_argument('--look')
    asked = asked.parse_args()
    files = dive()
    for k, place in enumerate(files):
        # A place to one part in 16 384 of its own distance, which the zoom never shows and which packs to half
        size = 2.0 ** np.floor(np.log2(np.maximum(np.abs(place), 1e-9))) / 16384
        (np.round(place / size) * size).astype('<f4').tofile(os.path.join(asked.out, f'stage{k}.f32'))
    if asked.look:
        draw(files, asked.look)
