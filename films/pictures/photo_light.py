"""What a photograph tells over the light of a film's globe: the picture a globe's `photo` wears (src/lib/globe_photo.ts).

  node scripts/pod.mjs run --pod <pod> --back films/pictures -- python3 films/pictures/photo_light.py <name>...

A name is a pair of files of photos/. A new one, once the place's own maps stand (earth_pieces.py), begins as a copy of the nearest pair, and photo_place.py finds its
camera; the film says that camera again in `photo`. When a picture is due again: docs/film_rules/frame.md, "A photograph's light".

- <name>.js is one still of the globe from the photograph's own place, without `photo`, printed as the shot that will wear it is (`white`, `contrast`,
  `saturation`, `clear`, `falloff`). Its `look` and `turn` are the photograph's, its scale may be less, its sides are multiples of four and may pass a film's bound: this
  script draws it in strips. It is read as text, so its two calls keep their shape and every number stays a literal, `exposure` and `contrast` among them. It is drawn at its
  `exposure` and at two stops more, whose steps are fine enough for the shadows.
- <name>.json tells the photograph (`photo`, `out`) and how it was seen: `focal`, its focal length in its own pixels; the rest only where it has them. `axis`, the pixels right and
  down from the middle its axis stands; `falls`, the stops its light has fallen by at the middle of its sides, as the square of the way there; `bends`, the lens's bend, shares of the second, fourth and sixth power of the tangent off the axis; `dust`, the specks on its sensor, x, y and radius; `hides`,
  the station's own parts, all that lies left of a line, x and y at its two ends and how soft; `wanted`, the columns of the still a shot sees, outside which nothing is told and the
  file weighs nothing; `edge`, for a photograph of the Earth's edge alone, the degrees off its middle it is mirrored at; `spread`, for one of the whole Earth, the
  pixels the colour of its warm grounds is spread over, nothing else of it told.

The photograph is laid into the still's straight view and moved onto it by the pixels the two are apart; both are taken back from the print to light, and what is left is the one
over the other. It prints how far it moved the photograph: a shift of 9 pixels or more is not believed, so a small "found over" on a picture that shows ground means a wrong camera.
"""
import json
import os
import re
import subprocess
import sys
import tempfile
import urllib.request

try:
    import cv2
except ImportError:
    subprocess.run([sys.executable, '-m', 'pip', 'install', '-q', '--break-system-packages', 'opencv-python-headless'], check=True)
    import cv2
import numpy as np
from PIL import Image
from scipy.ndimage import find_objects, gaussian_filter, label, map_coordinates, median_filter

# PHOTO_STOPS of src/lib/globe_photo.ts
STOPS = 6
MIDDLE = 0.18
HERE = 'films/pictures/'
ROOM = os.path.join(tempfile.gettempdir(), f'photo_{os.getpid()}')
SEEN = np.array([0.2126, 0.7152, 0.0722], np.float32)


def linear(shown, contrast, saturation):
    """The light before the print's contrast, of a picture as `developed` of globe_shader.ts shows it, 0..1"""
    v = np.clip(shown, 0, 0.9985) ** 2.2
    v = np.where(v > 0.5, 0.5 * (1 - np.log(np.maximum(2 * (1 - v), 1e-4))), v)
    # Each colour stands to its power over the print's brightness, and so taken back the three weigh one together
    v = np.maximum(v, 1e-6) ** (1 / saturation)
    even = v @ SEEN
    return v / even[..., None] * (MIDDLE * (even ** saturation / MIDDLE) ** (1 / contrast))[..., None]


def onward(x, y, down, turn, side):
    """Where a photograph of the Earth's edge alone goes on past its own sides: along the edge, turned back at `side` degrees off its middle as in a
    mirror, so a lens a little wider than its own finds no end of it. Tangents off its axis, y down"""
    d, t = np.radians(down), np.radians(-turn)
    ahead, level, head = np.array([np.cos(d), 0, -np.sin(d)]), np.array([0.0, 1.0, 0.0]), np.array([np.sin(d), 0, np.cos(d)])
    right, top = level * np.cos(t) + head * np.sin(t), head * np.cos(t) - level * np.sin(t)
    v = ahead + right * x[..., None] - top * y[..., None]
    v /= np.linalg.norm(v, axis=-1, keepdims=True)
    around, a = np.arctan2(v[..., 1], v[..., 0]), np.radians(side)
    around = a - abs((around + a) % (4 * a) - 2 * a)
    flat = np.sqrt(1 - v[..., 2] ** 2)
    v = np.stack([flat * np.cos(around), flat * np.sin(around), v[..., 2]], -1)
    far = v @ ahead
    return v @ right / far, -(v @ top) / far


def straight(photograph, wide, tall, focal, lens, aim=(0, 0)):
    """The photograph as a lens that bends nothing would hold it, which of it is the Earth's or the sky's, its dust, and the stops its lens took"""
    a = np.array(Image.open(photograph).convert('RGB'), np.float32)
    h, w = a.shape[:2]
    x, y = np.meshgrid((np.arange(wide) + 0.5 - wide / 2) / focal, (np.arange(tall) + 0.5 - tall / 2) / focal)
    if 'edge' in lens:
        x, y = onward(x, y, *aim, lens['edge'])
    q = x * x + y * y
    k = lens.get('bends', [0, 0, 0])
    d = 1 + k[0] * q + k[1] * q * q + k[2] * q ** 3
    f = lens.get('focal', focal)
    px, py = w / 2 + lens.get('axis', [0, 0])[0] + f * x * d - 0.5, h / 2 + lens.get('axis', [0, 0])[1] + f * y * d - 0.5
    for c in range(3):
        mid = median_filter(a[..., c], 3)
        hot = a[..., c] > mid * 1.35 + 9
        a[..., c] = np.where(hot, mid, a[..., c])
    if f > 1.2 * focal:
        a = np.stack([gaussian_filter(a[..., c], 0.45 * f / focal) for c in range(3)], -1)
    out = np.stack([map_coordinates(a[..., c], [py, px], order=1, mode='nearest') for c in range(3)], -1) / 255
    clear = ((px > 2) & (py > 2) & (px < w - 3) & (py < h - 3)).astype(np.float32)
    for x0, y0, x1, y1, more in lens.get('hides', []):
        # Left of a line down the photograph the station itself stands
        clear *= np.clip((px - (x0 + (x1 - x0) * (py - y0) / (y1 - y0)) - more) / more, 0, 1)
    specks = np.zeros((tall, wide), bool)
    for cx, cy, r in lens.get('dust', []):
        specks |= np.hypot(px - cx, py - cy) < r
    if 'wanted' in lens:
        x0, x1 = lens['wanted']
        at = np.arange(wide)[None]
        clear *= np.clip((at - x0) / 120, 0, 1) * np.clip((x1 - at) / 120, 0, 1)
    return out, clear, specks, lens.get('falls', 0) * ((px - w / 2) ** 2 + (py - h / 2) ** 2) / (w / 2) ** 2


def drawn(film, wide, tall):
    """The film's still, light before its print's contrast, from two exposures, in upright strips no larger than a still may be"""
    text = open(film, encoding='utf8').read()
    number = lambda key, plain: float(m.group(1)) if (m := re.search(rf'\b{key}: (-?[\d.]+)', text)) else plain
    contrast, saturation, stops = number('contrast', 1), number('saturation', 1), number('exposure', 0)
    many = -(-wide * tall // (3840 * 2160))
    strip = -(-wide // many // 4) * 4
    words, names = [], [(more, at) for more in (0, 2) for at in range(many)]
    os.makedirs(ROOM, exist_ok=True)
    for more, at in names:
        one = re.sub(r'\bexposure: -?[\d.]+', f'exposure: {stops + more}', text)
        one = re.sub(r'\bwidth: \d+', f'width: {strip}', one, count=1)
        one = re.sub(r"kind: 'globe', ", f"kind: 'globe', center: [{(wide / 2 - at * strip) / strip}, 0.5], ", re.sub(r'\bcenter: \[[^\]]*\], ', '', one))
        open(f'{ROOM}/{more}{at}.js', 'w').write(one)
        words += [f'{ROOM}/{more}{at}.js', f'{ROOM}/{more}{at}.png', '0.5', str(strip)]
    still = subprocess.run(['node', '.claude/skills/space-scene/scripts/space.mjs', 'still', *words], stdout=subprocess.PIPE, encoding='utf8')
    if still.returncode:
        sys.exit(f'{film} was not drawn:\n{still.stdout[-1500:]}')
    one, two = [np.concatenate([np.asarray(Image.open(f'{ROOM}/{more}{at}.png').convert('RGB'), np.float32) for at in range(many)], 1)[:, :wide] / 255 for more in (0, 2)]
    share = np.clip((0.8 - two.max(-1, keepdims=True)) / 0.15, 0, 1)
    return linear(one, contrast, saturation) * (1 - share) + linear(two, contrast, saturation) / 4 * share, one, contrast, saturation


def beside(seen, ours):
    """The photograph moved onto our picture by the few pixels the camera's solution and the maps are off by, a shift that changes slowly from
    place to place: found where both show the same shapes, and carried on over the sea and the clouds, where they do not"""
    wide, tall = seen.shape[1::-1]
    def even(a, s):
        g = a @ SEEN * 255
        m = cv2.GaussianBlur(g, (0, 0), s)
        return (g - m) / (m + 6)
    one, two = [np.clip(even(a, 12) * 220 + 128, 0, 255).astype(np.uint8) for a in (ours, seen)]
    shift = cv2.DISOpticalFlow_create(cv2.DISOPTICAL_FLOW_PRESET_MEDIUM).calc(one, two, None)
    x, y = np.meshgrid(np.arange(wide, dtype=np.float32), np.arange(tall, dtype=np.float32))
    there = cv2.remap(two, x + shift[..., 0], y + shift[..., 1], cv2.INTER_LINEAR).astype(np.float32)
    a, b = one.astype(np.float32), there
    blur = lambda v: cv2.GaussianBlur(v, (0, 0), 16)
    a, b = a - blur(a), b - blur(b)
    alike = blur(a * b) / np.sqrt(np.maximum(blur(a * a) * blur(b * b), 4))
    sure = np.clip((alike - 0.55) / 0.25, 0, 1) * (np.hypot(shift[..., 0], shift[..., 1]) < 9)
    k = 8
    small = lambda v: cv2.resize(v, (wide // k, tall // k), interpolation=cv2.INTER_AREA)
    weigh = small(sure.astype(np.float32))
    moves = [small((shift[..., c] * sure).astype(np.float32)) for c in (0, 1)]
    out, left = [np.zeros_like(weigh) for _ in moves], np.ones_like(weigh)
    for s in (5, 16, 50, 160):
        w = cv2.GaussianBlur(weigh, (0, 0), s)
        take = np.clip(w * 5, 0, 1) * left
        for c in (0, 1):
            out[c] += take * cv2.GaussianBlur(moves[c], (0, 0), s) / np.maximum(w, 1e-4)
        left = left - take
    out = [cv2.resize(v, (wide, tall), interpolation=cv2.INTER_CUBIC) for v in out]
    print('moved, pixels (5, 50, 95 of a hundred):', *(np.percentile(v, [5, 50, 95]).round(2) for v in out), 'found over', round(float((sure > 0.5).mean()), 2))
    return cv2.remap(seen.astype(np.float32), x + out[0], y + out[1], cv2.INTER_CUBIC, borderMode=cv2.BORDER_REPLICATE)


def fetched(photo):
    """The photograph on this machine, from where it is published"""
    kept = os.path.join(tempfile.gettempdir(), photo.rsplit('/', 1)[1])
    if not os.path.exists(kept):
        with urllib.request.urlopen(photo, timeout=120) as answer:
            data = answer.read()
        with open(kept, 'wb') as file:
            file.write(data)
    return kept


def told(name):
    film, out = f'{HERE}photos/{name}.js', HERE
    lens = json.load(open(f'{HERE}photos/{name}.json'))
    out += lens['out']
    photograph = fetched(lens['photo'])
    text = open(film, encoding='utf8').read()
    wide, tall = (int(re.search(rf'\b{key}: (\d+)', text).group(1)) for key in ('width', 'height'))
    angle = float(re.search(r'\bangle: ([\d.]+)', text).group(1))
    focal = tall / 2 / np.tan(np.radians(angle / 2))
    aim = [float(m.group(1)) for m in (re.search(r'look: \[([\d.-]+)', text), re.search(r'\bturn: ([\d.-]+)', text))]
    ours, shown, contrast, saturation = drawn(film, wide, tall)
    seen, clear, specks, lost = straight(photograph, wide, tall, focal, lens, aim)
    theirs = linear(np.clip(seen if 'spread' in lens else beside(seen.astype(np.float32), shown), 0, 1), contrast, saturation) * 2 ** lost[..., None]
    # In the black of the sky nothing is told
    dark = 0.004
    if 'spread' in lens:
        # Of a photograph from far off the colour alone, spread wide: its clouds stand elsewhere, and its light is another hour's
        disc = (gaussian_filter((ours.max(-1) > 0.02).astype(np.float32), lens['spread']) > 0.98).astype(np.float32)
        ours, theirs = [np.stack([gaussian_filter(a[..., c] * disc, lens['spread']) for c in range(3)], -1) for a in (ours, theirs)]
        clear = gaussian_filter(disc, lens['spread'])
        ours, theirs = [a / np.maximum(a @ SEEN, 1e-3)[..., None] for a in (ours, theirs)]
        # Of the sands and the dry grass: the sea's colour and the clouds' go by the air over them, which each hour's sun lights its own way
        clear = clear * gaussian_filter(np.clip((theirs[..., 0] / np.maximum(theirs[..., 2], 1e-3) - 1.25) / 0.5, 0, 1), lens['spread'] / 2)
    ratio = np.log2((theirs + dark) / (ours + dark))
    clear = clear * np.clip(gaussian_filter((ours.max(-1) > 0.004).astype(np.float32), 6) * 2 - 0.5, 0, 1)
    # Under a speck of the sensor's dust what stands beside it on the frame is told: the edge of the air lies level enough
    for part in find_objects(label(specks)[0]):
        s = slice(max(part[0].start - 60, 0), part[0].stop + 60), slice(max(part[1].start - 300, 0), part[1].stop + 300)
        round_ = (~specks[s]).astype(np.float32)
        held = np.clip(gaussian_filter(1 - round_, 5) * 2.4, 0, 1)
        for c in range(3):
            fill = gaussian_filter(ratio[s][..., c] * round_, (3, 70)) / np.maximum(gaussian_filter(round_, (3, 70)), 1e-4)
            ratio[s][..., c] = ratio[s][..., c] * (1 - held) + fill * held
    ratio = np.clip(ratio, -STOPS, STOPS) * clear[..., None]
    shades = 127 * (1 + np.sign(ratio) * np.sqrt(abs(ratio) / STOPS))
    shades += np.random.default_rng(4).random(shades.shape) - 0.5
    Image.fromarray(np.clip(shades + 0.5, 0, 255).astype(np.uint8)).save(out, quality=93, subsampling=0, optimize=True)
    on = clear > 0.99
    print(name, 'told, stops (5, 50, 95 of a hundred):', *(np.percentile(ratio[..., c][on], [5, 50, 95]).round(2) for c in range(3)), 'over', round(float(on.mean()), 2), 'of the picture;', os.path.getsize(out) >> 10, 'KB')


if __name__ == '__main__':
    for each in sys.argv[1:]:
        told(each)
