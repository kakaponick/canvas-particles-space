"""The Menger sponge of films/sponge as places in space, each file a shape of the field ('points:',
src/lib/shape_spec.ts): three 32-bit floats a place (across, down, away), the cube's side 1, its middle at 0.

A place is where a ray of the film's camera first meets the sponge, so what stands behind a wall is not there and the
cube reads as solid though a particle hides nothing. How closely the places stand is the light on the wall: the
upper face brightest, the inner walls darker the deeper they lie, the edges of the small cubes drawn in.

whole<n>.f32   the cube after n steps, seen from YAW, PITCH
packed.f32     what ten steps leave of it, packed solid: a cube of (20/27)^10 of the volume
cut.f32        the cube with the 27 parts drawn on it
cloud.f32      the dark the paint comes out of: a shell round the cube
sheet.f32      the area ten steps make, laid flat: 979 tiles, each as much as all the faces of the first cube, which is
               the full one in the middle; in sides of that cube, as every file is
The dive into the sponge has its own files and its own script, dive.py.

usage: python films/sponge/places.py films/sponge [--look <folder>]   (--look draws each as the camera sees it)"""
import argparse
import os
from concurrent.futures import ProcessPoolExecutor

import numpy as np

YAW, PITCH = 48.0, 24.0  # the side the cube is seen from, degrees: Orbit Angle -YAW and Elevation PITCH
SIZE = 0.235             # the cube's side as a share of a vertical frame's height (Shape Size)
AWAY = 0.5 / SIZE         # the scene's camera stands half the frame's height off: its distance in sides of the cube
DIVE = (0.25, 0.375, 0.0)  # the point the dive nears, one the cut comes back to every second step: (3a + b) / 8 for the cells
                           # a = (0, 1) and b = (2, 0) of a face
MOST = 65536             # the places a shape holds (SHAPE_POINTS)
LIGHT = {'top': 0.95, 'left': 0.42, 'right': 0.17}  # the share of its cells a wall fills by the side it faces


def turn(yaw, pitch):
    a, b = np.radians([yaw, pitch])
    ry = np.array([[np.cos(a), 0, np.sin(a)], [0, 1, 0], [-np.sin(a), 0, np.cos(a)]])
    rx = np.array([[1, 0, 0], [0, np.cos(b), -np.sin(b)], [0, np.sin(b), np.cos(b)]])
    return rx @ ry


def hollow(p, n):
    """Whether the points p of the unit cube (0 to 1) lie in what n steps took out."""
    out = np.zeros(len(p), bool)
    q = np.clip(p, 0, 1 - 1e-9)
    for _ in range(n):
        q = q * 3
        cell = np.floor(q)
        out |= (cell == 1).sum(1) >= 2
        q = q - cell
    return out


def meet(start, way, n):
    """Where rays (in the cube's own axes, 0 to 1) first meet the sponge of n steps: (hit, place, axis of the wall)."""
    grid = 3 ** n
    safe = np.where(np.abs(way) < 1e-12, 1e-12, way)
    t0, t1 = (0 - start) / safe, (1 - start) / safe
    near, far = np.minimum(t0, t1), np.maximum(t0, t1)
    enter, leave = near.max(1), far.min(1)
    axis = near.argmax(1)
    hit = np.zeros(len(start), bool)
    t = np.maximum(enter, 0)
    wall = axis.copy()
    live = np.flatnonzero(leave > t)
    # Cell by cell along the ray; a cell is asked for at its middle
    p = start + safe * (t[:, None] + 1e-9)
    cell = np.clip(np.floor(p * grid), 0, grid - 1).astype(np.int64)
    step = np.where(safe > 0, 1, -1)
    for _ in range(3 * grid + 3):
        if len(live) == 0:
            break
        solid = ~hollow((cell[live] + 0.5) / grid, n)
        hit[live[solid]] = True
        live = live[~solid]
        if len(live) == 0:
            break
        edge = (cell[live] + (step[live] > 0)) / grid
        times = (edge - start[live]) / safe[live]
        k = times.argmin(1)
        t[live] = times[np.arange(len(live)), k]
        wall[live] = k
        cell[live, k] += step[live, k]
        inside = ((cell[live] >= 0) & (cell[live] < grid)).all(1)
        live = live[inside]
    return hit, start + safe * t[:, None], wall


def screen(tone):
    """A tone of 0 to 1 laid as dots by spreading each cell's error to its neighbours (Floyd and Steinberg), row by row
    each way in turn: dots as even as the tone, with no clumps for the eye to read as grain."""
    high, wide = tone.shape
    work = [row.tolist() + [0.0] for row in tone]
    work.append([0.0] * (wide + 1))
    dots = np.zeros(tone.shape, bool)
    for y in range(high):
        row, below = work[y], work[y + 1]
        way = 1 if y % 2 == 0 else -1
        for x in (range(wide) if way == 1 else range(wide - 1, -1, -1)):
            v = row[x]
            on = v > 0.5
            if on:
                dots[y, x] = True
            miss = v - on
            if miss:
                row[x + way] += miss * 0.4375
                below[x - way] += miss * 0.1875
                below[x] += miss * 0.3125
                below[x + way] += miss * 0.0625
    return dots


def lit(place, wall, deep, n, thick, edge):
    """The light on a wall: its side, less the deeper it lies, the edges of the cubes it is cut into drawn in."""
    tone = np.choose(wall, [LIGHT['right'], LIGHT['top'], LIGHT['left']]) * deep
    grid = 3 ** n
    near = np.full(len(place), 9.0)
    for k in range(3):
        off = np.abs(place[:, k] * grid - np.round(place[:, k] * grid)) / grid
        near = np.where(wall == k, near, np.minimum(near, off))
    return np.where(near < thick, np.minimum(1, tone * edge + 0.1), tone)


def seen(rays, shade, reach):
    """The dots of a picture, its cells made as fine as MOST dots allow. `reach` is how far it goes from its middle."""
    cell = 2 * reach / 700
    for _ in range(3):
        wide = high = round(2 * reach / cell)
        x, y = np.meshgrid((np.arange(wide) + 0.5) * cell - reach, (np.arange(high) + 0.5) * cell - reach)
        at = np.stack([x.ravel(), y.ravel()], 1)
        hit, place, tone = rays(at, shade)
        picture = np.zeros(wide * high)
        picture[hit] = tone
        total = picture.sum()
        if abs(total / (MOST * 0.985) - 1) < 0.012:
            break
        cell *= np.sqrt(total / (MOST * 0.985))
    dots = screen(picture.reshape(high, wide)).ravel()
    every = np.zeros((wide * high, 3))
    every[hit] = place
    out = every[dots & hit]
    return out[np.random.default_rng(7).permutation(len(out))[:MOST]]


def through(n, about, away, side=1.0):
    """The rays of the film's camera, `away` from the point `about` of the cube, met by the sponge of n steps."""
    turned = turn(YAW, PITCH)
    def rays(at, shade):
        way = np.column_stack([at, np.full(len(at), away)])
        way /= np.linalg.norm(way, axis=1)[:, None]
        start = np.array([0, 0, -away]) @ turned / side + about
        hit, place, wall = meet(np.broadcast_to(start, way.shape).copy(), way @ turned, n)
        return hit, (place[hit] - about) * side, shade(place[hit], wall[hit])
    return rays


def whole(n, side=1.0, cut=None):
    """The cube after n steps; `cut` draws the edges of the parts a step is about to cut it into."""
    def shade(place, wall):
        deep = np.exp(-5 * np.minimum(place, 1 - place).min(1)) if n else np.ones(len(place))
        lines = n if cut is None else cut
        return lit(place, wall, deep, lines, (0.0022 if cut is None else 0.005) / side * (1 if n < 3 else 0.6), 2.2)
    return seen(through(n, np.full(3, 0.5), AWAY, side), shade, 1.05 * side)


def sheet(across=979.14 ** 0.5):
    """The area of the cube after ten steps laid flat beside the cube's own at first: a square of 31.3 by 31.3 tiles, each
    as much as the whole cube's faces were, the first tile full and the rest their edges and a thin grain."""
    cells = 1000
    g = (np.arange(cells) + 0.5) / cells
    x, y = np.meshgrid(g, g)
    tx, ty = x * across, y * across
    u, v = tx - across / 2 + 0.5, ty - across / 2 + 0.5
    edge = np.minimum(np.abs(u - np.round(u)), np.abs(v - np.round(v)))
    tone = np.where(edge < 0.055, 0.34, 0.035)
    middle = (np.abs(tx - across / 2) < 0.5) & (np.abs(ty - across / 2) < 0.5)
    tone = np.where(middle, 1.0, tone)
    tone *= min(1.0, MOST * 0.98 / tone.sum())
    dots = screen(tone)
    out = np.column_stack([x[dots] - 0.5, y[dots] - 0.5, np.zeros(dots.sum())]) * across * 6 ** 0.5
    return out[np.random.default_rng(7).permutation(len(out))[:MOST]]


def cloud():
    rng = np.random.default_rng(7)
    way = rng.normal(size=(MOST, 3))
    way /= np.linalg.norm(way, axis=1)[:, None]
    return way * (0.75 + 0.5 * rng.random((MOST, 1)))


def draw(place, path, away, size=1080, scale=620, flat=False):
    from PIL import Image
    q = place if flat else place @ turn(YAW, PITCH).T
    near = away / (away + q[:, 2]) if away else 1
    x = (q[:, 0] * near * scale + size / 2).astype(int)
    y = (q[:, 1] * near * scale + size / 2).astype(int)
    ok = (x >= 0) & (y >= 0) & (x < size - 1) & (y < size - 1)
    light_ = np.zeros((size, size))
    for dx in (0, 1):
        for dy in (0, 1):
            np.add.at(light_, (y[ok] + dy, x[ok] + dx), 0.42)
    tone = 1 - np.exp(-light_ * 1.3)
    Image.fromarray((tone[..., None] * np.array([255, 214, 150])).astype('uint8')).save(path)


NAMES = [f'whole{n}' for n in range(5)] + ['cut', 'packed', 'sheet', 'cloud']


def make(name):
    if name == 'cut':
        return whole(0, cut=1)
    if name == 'packed':
        return whole(0, (20 / 27) ** (10 / 3))
    if name == 'sheet':
        return sheet()
    if name == 'cloud':
        return cloud()
    return whole(int(name[-1]))


if __name__ == '__main__':
    asked = argparse.ArgumentParser()
    asked.add_argument('out')
    asked.add_argument('--look')
    asked.add_argument('--only', help='some of the names, a comma between them')
    asked = asked.parse_args()
    names = [n for n in NAMES if not asked.only or n in asked.only.split(',')]
    # Each file is its own work, so they are made side by side
    with ProcessPoolExecutor(min(6, max(1, (os.cpu_count() or 2) // 2))) as pool:
        made = dict(zip(names, pool.map(make, names)))
    for name, place in made.items():
        # Seven hundredths of a thousandth of what the shape shows is under a tenth of a pixel, and packs to half
        fine = np.abs(place).max() / 16384
        place = np.round(place / fine) * fine
        place.astype('<f4').tofile(os.path.join(asked.out, name + '.f32'))
        print(name, len(place), 'places', place.min(0).round(3), place.max(0).round(3))
        if asked.look:
            os.makedirs(asked.look, exist_ok=True)
            if name == 'sheet':
                draw(place, os.path.join(asked.look, name + '.png'), 0, flat=True, scale=13)
            else:
                draw(place, os.path.join(asked.look, name + '.png'), AWAY, scale=518)
