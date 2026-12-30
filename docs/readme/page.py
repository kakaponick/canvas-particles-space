"""The README's first picture: a page of the engine's own setting names, and a spinning black hole that passes over it.

    node docs/readme/lens.mjs scratch/readme               the hole's rays and the names, by the engine
    python docs/readme/page.py still                       page-light.webp and page-dark.webp, here
    python docs/readme/page.py frames <part> <parts>       a part of the moving picture's frames; the parts run side by side
    python docs/readme/page.py film light|dark             page-<theme>.avif of all the frames, here

The names are set as GitHub sets inline code, and what is not ink is clear, so the picture has no ground of its own and
lies on the reader's page, whatever its theme. Needs numpy, OpenCV, Pillow and Consolas.
"""
import json
import math
import pathlib
import sys

import cv2
import numpy as np
from PIL import Image, ImageDraw, ImageFont

HERE = pathlib.Path(__file__).parent
FOLDER = HERE.parent.parent / 'scratch' / 'readme'
PAGE = json.loads((FOLDER / 'page.json').read_text())
POINTS, HALF = PAGE['points'], PAGE['half']
LENS = np.fromfile(FOLDER / 'lens.f32', np.float32).reshape(POINTS, POINTS, 2)
EDGE = np.array(PAGE['edge'] + PAGE['edge'][:1])

# In the README's own pixels: its column, a line of code chips every 28, 13.6 px type
WIDTH, HEIGHT, LINE = 880, 520, 28
RING = 176
# The page repeats past its edge, wide enough for every name to stand on it once
PAGE_WIDTH, PAGE_LINES = 1760, 90
SHARP = 4
FADE_X, FADE_Y = 36, 56
# Once round its path, and it starts again where it began
SECONDS, RATE = 15, 20
STILL, MOVING = 2, 1.5
# What GitHub draws with: the text's colour, and how much of it makes a chip's ground
THEMES = {'light': ((31, 35, 40), 0.070), 'dark': ((240, 246, 252), 0.080)}
# The families a visitor knows by name come first, from the page's top
FIRST = ['black-hole', 'lensing', 'supernova', 'companion', 'photon-ring', 'ringdown', 'galaxy', 'sun', 'flows', 'nebula']


def page():
    order = sorted(PAGE['settings'], key=lambda one: FIRST.index(one['category']) if one['category'] in FIRST else len(FIRST))
    names = [one['key'] for one in order]
    size = (PAGE_WIDTH * SHARP, PAGE_LINES * LINE * SHARP)
    ground, ink = Image.new('L', size), Image.new('L', size)
    on_ground, on_ink = ImageDraw.Draw(ground), ImageDraw.Draw(ink)
    face = ImageFont.truetype('consola.ttf', 13.6 * SHARP)
    at = 0
    for line in range(PAGE_LINES):
        row, wide = [], 0
        while True:
            name = names[at % len(names)]
            width = face.getlength(name) / SHARP + 11
            if wide + width + 6 > PAGE_WIDTH:
                break
            row.append((name, width))
            wide += width + 6
            at += 1
        # What a line lacks to the page's width goes between its chips, so the page meets itself
        gap = 6 + (PAGE_WIDTH - wide) / len(row)
        x, y = gap / 2, line * LINE + 3
        for name, width in row:
            on_ground.rounded_rectangle([x * SHARP, y * SHARP, (x + width) * SHARP, (y + 22) * SHARP], 6 * SHARP, fill=255)
            on_ink.text(((x + 5.5) * SHARP, (y + 11.3) * SHARP), name, font=face, fill=255, anchor='lm')
            x += width + gap
    print(f'{at} chips for {len(names)} names')
    return halves(ground), halves(ink)


def halves(image):
    levels = [np.asarray(image, np.float32) / 255]
    for _ in range(7):
        a = levels[-1]
        a = a[:a.shape[0] // 2 * 2, :a.shape[1] // 2 * 2]
        levels.append((a[::2, ::2] + a[1::2, ::2] + a[::2, 1::2] + a[1::2, 1::2]) / 4)
    return levels


def read(sheet, x, y, wrap):
    if wrap:
        x, y = x % sheet.shape[1], y % sheet.shape[0]
    edge = cv2.BORDER_WRAP if wrap else cv2.BORDER_REPLICATE
    return cv2.remap(sheet, x.astype(np.float32), y.astype(np.float32), cv2.INTER_LINEAR, borderMode=edge)


def seen(sheets, x, y, density, finer):
    """The page as the hole at (x, y) shows it: how much ground, ink and shadow lies on each pixel"""
    n = density * finer
    wide, high = round(WIDTH * density), round(HEIGHT * density)
    across, down = np.meshgrid(((np.arange(wide * finer) + 0.5) / n).astype(np.float32), ((np.arange(high * finer) + 0.5) / n).astype(np.float32))
    dx, dy = (across - x) / RING, (down - y) / RING
    away = np.hypot(dx, dy)
    ray = read(LENS, (dx / HALF + 1) / 2 * (POINTS - 1), (dy / HALF + 1) / 2 * (POINTS - 1), False)
    # Past the map's edge the bend is the far field's, one over the distance
    inside = (np.abs(dx) < HALF - 0.01) & (np.abs(dy) < HALF - 0.01)
    from_x = np.where(inside, ray[..., 0], dx - dx / away ** 2) * RING + x
    from_y = np.where(inside, ray[..., 1], dy - dy / away ** 2) * RING + y
    from_x, from_y = from_x * SHARP, from_y * SHARP
    stretch = np.sqrt(np.maximum(np.abs(np.gradient(from_x, axis=1)), np.abs(np.gradient(from_y, axis=1))) *
                      np.maximum(np.abs(np.gradient(from_x, axis=0)), np.abs(np.gradient(from_y, axis=0))))
    level = np.clip(np.log2(np.maximum(stretch, 1)), 0, 7).round().astype(int)
    shadow = away < np.interp(np.degrees(np.arctan2(-dy, dx)) % 360, np.arange(361), EDGE)
    got = []
    for levels in sheets:
        one = np.zeros(from_x.shape, np.float32)
        for k, sheet in enumerate(levels):
            here = level == k
            if here.any():
                whole = read(sheet, (from_x + 0.5) / 2 ** k - 0.5, (from_y + 0.5) / 2 ** k - 0.5, True)
                one[here] = whole[here]
        got.append(np.where(shadow, 0, one))
    got.append(shadow.astype(np.float32))
    return [one.reshape(high, finer, wide, finer).mean((1, 3)) for one in got]


def printed(ground, ink, shadow, theme):
    """Ink of one colour, more or less of it, and the shadow, which is black on any page"""
    colour, chip = THEMES[theme]
    cover = ground * chip * (1 - ink) + ink
    h, w = cover.shape
    ease = lambda t: np.clip(t, 0, 1) ** 2 * (3 - 2 * np.clip(t, 0, 1))
    side = ease(np.minimum(np.arange(w) + 0.5, w - np.arange(w) - 0.5) / (FADE_X * w / WIDTH))
    foot = ease(np.minimum(np.arange(h) + 0.5, h - np.arange(h) - 0.5) / (FADE_Y * h / HEIGHT))
    cover = cover * side[None] * foot[:, None]
    alpha = cover + shadow
    tint = np.where(shadow > 0, np.divide(cover, alpha, out=np.zeros_like(alpha), where=alpha > 0), 1)
    rgba = np.dstack([tint * channel for channel in colour] + [alpha * 255])
    return Image.fromarray(np.clip(rgba.round(), 0, 255).astype(np.uint8), 'RGBA')


def place(turn):
    """Where the hole stands, `turn` of the way round its path"""
    angle = turn * 2 * math.pi
    return 440 + 172 * math.cos(angle), 256 + 38 * math.sin(angle)


def still():
    layers = seen(page(), *place(0), STILL, 3)
    for theme in THEMES:
        file = HERE / f'page-{theme}.webp'
        printed(*layers, theme).save(file, quality=88, alpha_quality=80, method=6)
        print(file.name, file.stat().st_size // 1024, 'KB')


def frames(part, parts):
    cv2.setNumThreads(2)
    sheets = page()
    for number in range(int(part), SECONDS * RATE, int(parts)):
        layers = seen(sheets, *place(number / (SECONDS * RATE)), MOVING, 2)
        Image.fromarray(np.dstack([(one * 255).round().astype(np.uint8) for one in layers])).save(FOLDER / f'frame-{number:03}.png', compress_level=1)


def film(theme):
    pictures = []
    for number in range(SECONDS * RATE):
        layers = np.asarray(Image.open(FOLDER / f'frame-{number:03}.png'), np.float32) / 255
        pictures.append(printed(layers[..., 0], layers[..., 1], layers[..., 2], theme))
    file = HERE / f'page-{theme}.avif'
    pictures[0].save(file, save_all=True, append_images=pictures[1:], duration=1000 // RATE, loop=0, quality=22, speed=5)
    print(file.name, file.stat().st_size // 1024, 'KB')


if __name__ == '__main__':
    {'still': still, 'frames': frames, 'film': film}[sys.argv[1]](*sys.argv[2:])
