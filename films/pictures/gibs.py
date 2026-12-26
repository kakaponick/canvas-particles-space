"""NASA's GIBS as the maps of this folder ask it (https://www.earthdata.nasa.gov/engage/open-data-services-software/
earthdata-developer-portal/gibs-api, free of any claim): a layer's picture of a day over a piece of the world, and a measured one
turned from its colours back into numbers. Every tile is kept in the machine's temporary folder, so a second run fetches none.
"""
import hashlib
import io
import os
import re
import subprocess
import sys
import tempfile
import time
import urllib.error
import urllib.request
from concurrent.futures import ThreadPoolExecutor

import numpy as np

try:
    from PIL import Image
except ModuleNotFoundError:  # a rented pod has numpy and scipy alone
    subprocess.run([sys.executable, '-m', 'pip', 'install', '-q', '--break-system-packages', 'pillow'], check=True)
    from PIL import Image

Image.MAX_IMAGE_PIXELS = None
URL = ('https://gibs.earthdata.nasa.gov/wms/epsg4326/best/wms.cgi?SERVICE=WMS&VERSION=1.3.0&REQUEST=GetMap&CRS=EPSG:4326&STYLES='
       '&FORMAT=image/{}&TRANSPARENT=TRUE&LAYERS={}{}&BBOX={},{},{},{}&WIDTH={}&HEIGHT={}')
SCALES = 'https://gibs.earthdata.nasa.gov/colormaps/v1.3/{}.xml'
KEPT = os.path.join(tempfile.gettempdir(), 'gibs')
TILE = 1024
AT_ONCE = 8


def fetched(url):
    path = os.path.join(KEPT, hashlib.sha1(url.encode()).hexdigest())
    if os.path.exists(path):
        with open(path, 'rb') as file:
            return file.read()
    for wait in (1, 3, 8, 20, 0):
        try:
            with urllib.request.urlopen(url, timeout=90) as answer:
                body = answer.read()
            if body[:5] in (b'<?xml', b'<Serv') and not url.endswith('.xml'):
                raise OSError(body[:300])  # the service sheds load with a 5xx or a page of text
            os.makedirs(KEPT, exist_ok=True)
            part = f'{path}.{os.getpid()}'
            with open(part, 'wb') as file:
                file.write(body)
            os.replace(part, path)
            return body
        except Exception as error:
            if isinstance(error, urllib.error.HTTPError) and error.code == 404:
                raise
            last = error
            time.sleep(wait)
    raise last


def tiled(layer, day, box, wide, tall, kind, mode):
    west, south, east, north = box
    out = np.zeros((tall, wide, len(mode)), np.uint8)
    across, down = (east - west) / wide, (north - south) / tall
    jobs = [(x, y, min(TILE, wide - x), min(TILE, tall - y)) for y in range(0, tall, TILE) for x in range(0, wide, TILE)]

    def one(job):
        x, y, w, h = job
        url = URL.format(kind, layer, day and '&TIME=' + day, north - (y + h) * down, west + x * across, north - y * down, west + (x + w) * across, w, h)
        out[y:y + h, x:x + w] = np.asarray(Image.open(io.BytesIO(fetched(url))).convert(mode))
    with ThreadPoolExecutor(AT_ONCE) as pool:
        list(pool.map(one, jobs))
    return out


def picture(layer, day, box, wide, tall):
    """A layer's own colours, bytes; black where the satellite saw nothing"""
    return tiled(layer, day, box, wide, tall, 'jpeg', 'RGB')


def native(layer, day, box, wide, tall):
    """The same for a layer of 250 m at its own fineness, from the tiles as NASA keeps them, compressed once and drawn anew by nobody:
    the box's corner is rounded to one of their pixels, a hundred metres at most"""
    left, top = round((box[0] + 180) / 360 * 163840), round((90 - box[3]) / 360 * 163840)
    side = 512
    out = np.zeros((tall, wide, 3), np.uint8)
    jobs = [(row, column) for row in range(top // side, (top + tall - 1) // side + 1) for column in range(left // side, (left + wide - 1) // side + 1)]

    def one(job):
        row, column = job
        try:
            tile = np.asarray(Image.open(io.BytesIO(fetched(f'https://gibs.earthdata.nasa.gov/wmts/epsg4326/best/{layer}/default/{day}/250m/8/{row}/{column}.jpg'))).convert('RGB'))
        except urllib.error.HTTPError as error:
            if error.code != 404:
                raise
            return  # nothing was seen there
        y, x = row * side - top, column * side - left
        out[max(y, 0):y + side, max(x, 0):x + side] = tile[max(-y, 0):tall - y, max(-x, 0):wide - x]
    with ThreadPoolExecutor(AT_ONCE * 3) as pool:
        list(pool.map(one, jobs))
    return out


# The curve NASA's true-colour pictures are printed by (the MODIS Rapid Response System's), bytes of 1.1 of the sunlight
PRINTED = ([0, 110, 160, 210, 240, 255], [0, 30, 60, 120, 190, 255])


def reflected(bytes_):
    """The share of the sunlight a true-colour picture's bytes stand for"""
    return (np.interp(np.arange(256), *PRINTED) / 255 * 1.1).astype(np.float32)[bytes_]


def measured(layer, scale, day, box, wide, tall):
    """A measured layer as numbers, in its scale's units; not a number where nothing was measured"""
    seen = tiled(layer, day, box, wide, tall, 'png', 'RGBA').astype(np.uint32)
    values = np.full(1 << 24, np.nan, np.float32)
    for entry in re.findall(r'<ColorMapEntry ([^>]*)/>', fetched(SCALES.format(scale)).decode()):
        told = dict(re.findall(r'(\w+)="([^"]*)"', entry))
        ends = [float(n) for n in re.findall(r'-?\d+\.?\d*(?:[eE][-+]?\d+)?', told.get('value') or told.get('sourceValue', ''))]
        if not ends or told.get('transparent') == 'true':
            continue
        r, g, b = map(int, told['rgb'].split(','))
        values[r << 16 | g << 8 | b] = np.mean(ends[:2])
    out = values[seen[..., 0] << 16 | seen[..., 1] << 8 | seen[..., 2]]
    out[seen[..., 3] < 128] = np.nan
    return out


# A camera and an eye take green round 530 nanometres, VIIRS at 551, where sand is brighter and the sea darker: the light at 530
# lies this share of the way from its green to its blue, taken at 488
TO_CAMERA = (551 - 530) / (551 - 488)


def as_seen(colours):
    """VIIRS's colours, bytes or finer, with the green a camera takes, worked out in the light a globe reads them as"""
    light = (np.clip(colours, 0, 255) / 255).astype(np.float32) ** 2.2
    out = np.array(colours, np.float32)
    out[..., 1] = (light[..., 1] + TO_CAMERA * (light[..., 2] - light[..., 1])) ** (1 / 2.2) * 255
    return out


def as_measured(colours):
    """The way back: the green VIIRS measured, out of the one a camera takes"""
    light = (np.clip(colours, 0, 255) / 255).astype(np.float32) ** 2.2
    out = np.array(colours, np.float32)
    out[..., 1] = np.clip((light[..., 1] - TO_CAMERA * light[..., 2]) / (1 - TO_CAMERA), 0, 1) ** (1 / 2.2) * 255
    return out
