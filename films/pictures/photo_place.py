"""Where a photograph of the Earth was taken from: the camera a globe's `photo` and photo_light.py want of it.

  node scripts/pod.mjs run --pod <pod> --back films/pictures -- python3 films/pictures/photo_place.py <name> [<turns>]

<name> is a pair of photos/, as photo_light.py has it: <name>.js draws the globe over that place with its bare ground and no clouds, from a guess some two
degrees and ten degrees of the compass off, its `sun` the hour's; <name>.json holds `photo` and `focal`, the lens's millimetres over the sensor's width times the
picture's pixels. Turn by turn (3) the globe is drawn, its features are matched with the photograph's, and the camera and the bend of the lens are set by those that
hold together. Each turn prints how many hold and how far off the middle one is: done when half a thousand hold within a pixel of the still, along all of its
rows that show ground. <name>.json is written anew; the last line is the camera, for <name>.js and for the film's `photo`.

A photograph of the Earth's edge alone shares no ground with the globe: its `look` and `turn` are read off the edge's own curve.
"""
import json
import os
import re
import subprocess
import sys
import tempfile

import photo_light as light
from photo_light import HERE, cv2, np
from PIL import Image
from scipy.optimize import least_squares

EARTH = 6371.0
# The still's width, pixels: its features are matched at this size
WIDE = 1840


def axes(latitude, longitude):
    """East, north and up at a place of the world"""
    a, o = np.radians([latitude, longitude])
    return (np.array([-np.sin(o), np.cos(o), 0]), np.array([-np.sin(a) * np.cos(o), -np.sin(a) * np.sin(o), np.cos(a)]),
            np.array([np.cos(a) * np.cos(o), np.cos(a) * np.sin(o), np.sin(a)]))


def camera(latitude, longitude, height, down, heading, turn):
    """Its right, its top, where it looks and its place, km from the middle, as globe_view.ts has them"""
    east, north, up = axes(latitude, longitude)
    over = lambda a, h: (north * np.cos(np.radians(a)) + east * np.sin(np.radians(a))) * np.cos(np.radians(h)) + up * np.sin(np.radians(h))
    ahead, level, head = over(heading, -down), over(heading + 90, 0), over(heading, 90 - down)
    t = np.radians(-turn)
    return level * np.cos(t) + head * np.sin(t), head * np.cos(t) - level * np.sin(t), ahead, up * (EARTH + height)


def seen(places, pose, wide, tall):
    """The photograph's pixels of places of the world; `pose` ends with the focal length and the lens's bend"""
    right, top, ahead, at = camera(*pose[:6])
    v = places - at
    x, y = v @ right / (v @ ahead), v @ top / (v @ ahead)
    q = x * x + y * y
    d = pose[6] * (1 + pose[7] * q + pose[8] * q * q)
    return np.stack([wide / 2 + x * d, tall / 2 - y * d], -1)


def grounds(pixels, pose, wide, tall):
    """The places of the ground a straight lens sees at pixels of the still, and which of them are any"""
    right, top, ahead, at = camera(*pose[:6])
    v = ahead + right * ((pixels[:, 0] - wide / 2) / pose[6])[:, None] - top * ((pixels[:, 1] - tall / 2) / pose[6])[:, None]
    v /= np.linalg.norm(v, axis=1, keepdims=True)
    b = v @ at
    d = b * b - at @ at + EARTH * EARTH
    return at + v * (-b - np.sqrt(np.maximum(d, 0)))[:, None], d > 0


def even(picture):
    """Its red, where the ground tells most, by how it stands out of what lies round it"""
    g = picture[..., 0].astype(np.float32)
    m = cv2.GaussianBlur(g, (0, 0), 14)
    s = np.sqrt(cv2.GaussianBlur((g - m) ** 2, (0, 0), 28))
    return np.clip((g - m) / (s + 3) * 42 + 128, 0, 255).astype(np.uint8)


def numbers(text, key):
    return [float(v) for v in re.search(rf'\b{key}: \[?([-\d., ]+)', text).group(1).strip(' ,').split(',')]


def told(text, pose, tall):
    """The film's text with the camera of `pose`"""
    pairs = {'face': f'[{pose[0]:.6f}, {pose[1]:.6f}]', 'turn': f'{pose[5]:.5f}', 'height': f'{pose[2]:.4f}', 'angle': f'{2 * np.degrees(np.arctan(tall / 2 / pose[6])):.5f}',
             'look': f'[{pose[3]:.5f}, {pose[4] % 360:.5f}]'}
    before, call = text.split("draw({", 1)
    for key, value in pairs.items():
        call = re.sub(rf'\b{key}: (\[[^\]]*\]|[-\d.]+)', f'{key}: {value}', call, count=1)
    return before + 'draw({' + call


if __name__ == '__main__':
    name, turns = sys.argv[1], int(sys.argv[2]) if len(sys.argv) > 2 else 3
    film = open(f'{HERE}photos/{name}.js', encoding='utf8').read()
    lens = json.load(open(f'{HERE}photos/{name}.json'))
    photograph = np.asarray(Image.open(light.fetched(lens['photo'])).convert('RGB'))
    tall, wide = photograph.shape[:2]
    share, high = wide / WIDE, round(tall * WIDE / wide / 4) * 4
    call = film.split('draw({', 1)[1]
    pose = np.array([*numbers(call, 'face'), numbers(call, 'height')[0], *numbers(call, 'look'), numbers(call, 'turn')[0], lens['focal'], 0, 0])
    height = pose[2]
    sift, room = cv2.SIFT_create(12000, 3, 0.015, 14), tempfile.mkdtemp()
    spots, words = sift.detectAndCompute(even(cv2.resize(photograph, (WIDE, high), interpolation=cv2.INTER_AREA)), None)
    spots = np.array([one.pt for one in spots])
    for turn in range(turns):
        # The still's frame is the photograph's, so its lens is as wide
        still = re.sub(r'\bheight: \d+', f'height: {high}', re.sub(r'\bwidth: \d+', f'width: {WIDE}', told(film, pose, tall), count=1), count=1)
        open(f'{room}/still.js', 'w').write(still)
        subprocess.run(['node', '.claude/skills/space-scene/scripts/space.mjs', 'still', f'{room}/still.js', f'{room}/still.png', '0.5'], check=True, stdout=subprocess.DEVNULL)
        ours, theirs = sift.detectAndCompute(even(np.asarray(Image.open(f'{room}/still.png').convert('RGB'))), None)
        ours = np.array([one.pt for one in ours])
        pairs = np.array([(a.queryIdx, a.trainIdx) for a, b in cv2.BFMatcher().knnMatch(words, theirs, k=2) if a.distance < 0.78 * b.distance])
        pixels, drawn = (spots[pairs[:, 0]] + 0.5) * share, (ours[pairs[:, 1]] + 0.5) * share
        places, on = grounds(drawn, pose, wide, tall)
        pixels, places = pixels[on], places[on]
        middle = places.mean(0)
        found, _, _, hold = cv2.solvePnPRansac(places - middle, pixels, np.array([[pose[6], 0, wide / 2], [0, pose[6], tall / 2], [0, 0, 1.0]]), None, iterationsCount=20000,
                                               reprojectionError=(10 if turn == 0 else 4.5) * share, flags=cv2.SOLVEPNP_EPNP)
        if not found or len(hold) < 40:
            sys.exit(f'{len(pairs)} features alike, too few of them together: a nearer guess, or a clearer ground')
        hold = hold.ravel()
        # The height is held near the guess, for a longer lens from higher up sees nearly the same
        off = lambda p: np.append(((seen(places[hold], p, wide, tall) - pixels[hold]) / share).ravel(), [(p[2] - height) / 2, p[7] * 20, p[8] * 20])
        pose = least_squares(off, pose, loss='soft_l1', x_scale=[0.1, 0.1, 5, 0.5, 0.5, 0.5, pose[6] / 200, 0.05, 0.05], max_nfev=400).x
        far = np.linalg.norm(seen(places, pose, wide, tall) - pixels, axis=1) / share
        rows = [int(((far < 2) & (pixels[:, 1] // (tall / 4) == row)).sum()) for row in range(4)]
        print(f'turn {turn + 1}: {len(pairs)} features alike, {(far < 2).sum()} within 2 pixels of {WIDE}, half of those within {np.median(far[far < 2]):.2f}; by quarters of the frame from its head {rows}')
    lens.update(focal=round(pose[6], 2), bends=[round(pose[7], 5), round(pose[8], 5), 0])
    open(f'{HERE}photos/{name}.json', 'w', encoding='utf8', newline='\n').write(json.dumps(lens).replace(', "', ',\n "') + '\n')
    camera_ = told(film, pose, tall).split('draw({', 1)[1]
    print(', '.join(re.search(rf'\b{key}: (\[[^\]]*\]|[-\d.]+)', camera_).group(0) for key in ('face', 'turn', 'height', 'angle', 'look')))
