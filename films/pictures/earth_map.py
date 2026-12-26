"""The Earth a film's globe is wrapped in: one real day as weather satellites saw it, clouds and all.

  node scripts/pod.mjs run --pod shared --bare --back films/pictures -- python3 films/pictures/earth_map.py [YYYY-MM-DD]

It asks NASA's GIBS (https://www.earthdata.nasa.gov/engage/open-data-services-software/earthdata-developer-portal/gibs-api,
free of any claim) for the true-colour pictures VIIRS took that day from two satellites half an orbit apart, their light
already freed of the air's own blue, so a globe's `air` may lay it on anew. Where one satellite looked into the Sun's glint
on the sea, a grey band, the other did not: there the darker of the two is taken. The pictures are
kept as they come: read to the power of 2.2, as a globe reads its map, they give the sands of the Sahara 0.57, 0.38 and 0.25
of the sunlight and the open sea under 0.02.

earth_map.jpg     the whole Earth, 8192 by 4096, longitude -180..180, latitude 90..-90
earth_near.jpg    longitude -21..70, latitude 75..-8, Africa, Europe and the Near East, 90 pixels a degree: a globe's `near`
"""
import io
import sys
import time
import urllib.request
from concurrent.futures import ThreadPoolExecutor

import numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter

DAY = sys.argv[1] if len(sys.argv) > 1 else '2025-04-03'
SATELLITES = ('VIIRS_SNPP_CorrectedReflectance_TrueColor', 'VIIRS_NOAA20_CorrectedReflectance_TrueColor')
URL = ('https://gibs.earthdata.nasa.gov/wms/epsg4326/best/wms.cgi?SERVICE=WMS&VERSION=1.3.0&REQUEST=GetMap&CRS=EPSG:4326&STYLES='
       '&FORMAT=image/jpeg&LAYERS={}&TIME={}&BBOX={},{},{},{}&WIDTH={}&HEIGHT={}')
TILE = 1024


def tile(layer, south, west, north, east, wide, tall):
    for wait in (1, 3, 8, 20, 0):
        try:
            with urllib.request.urlopen(URL.format(layer, DAY, south, west, north, east, wide, tall), timeout=90) as answer:
                return np.asarray(Image.open(io.BytesIO(answer.read())).convert('RGB'))
        except Exception as error:  # the service sheds load with a 5xx or a page of text
            last = error
            time.sleep(wait)
    raise last


def picture(layer, west, south, east, north, wide, tall):
    out = np.zeros((tall, wide, 3), np.uint8)
    per = (east - west) / wide
    jobs = [(x, y, min(TILE, wide - x), min(TILE, tall - y)) for y in range(0, tall, TILE) for x in range(0, wide, TILE)]

    def one(job):
        x, y, w, h = job
        out[y:y + h, x:x + w] = tile(layer, north - (y + h) * per, west + x * per, north - y * per, west + (x + w) * per, w, h)
    with ThreadPoolExecutor(12) as pool:
        list(pool.map(one, jobs))
    return out


def earth(west, south, east, north, wide, tall):
    a, b = [picture(layer, west, south, east, north, wide, tall).astype(np.float32) for layer in SATELLITES]
    # No picture there: a gap between two swaths, or the night
    for one, other in ((a, b), (b, a)):
        empty = one.max(2) < 3
        one[empty] = other[empty]
    # Glint is a veil: wide, smooth and grey. Judged on pictures blurred past the clouds, the darker one is taken where they part
    blur = wide / (east - west) * 0.35
    dark = [gaussian_filter(np.minimum(one, 140).min(2), blur) for one in (a, b)]
    share = np.clip((dark[0] - dark[1]) / 14 - 0.4, 0, 1)
    share = gaussian_filter(share, blur)[..., None]
    both = a * (1 - share) + b * share
    # Round each pole neither saw it, or saw it in the last of the light: snow, from the first row that is bright all round it
    if south <= -90 and north >= 90:
        for rows in (both, both[::-1]):
            bright = gaussian_filter(rows[:tall // 8].max(2), 4, mode=('nearest', 'wrap')) > 130
            first = gaussian_filter(np.argmax(bright, 0).astype(np.float32) + tall / 400, wide / 200, mode='wrap')
            snow = np.clip((first - np.arange(tall // 8)[:, None]) / (tall / 400) + 0.5, 0, 1)[..., None]
            rows[:tall // 8] = rows[:tall // 8] * (1 - snow) + np.array([236, 238, 243]) * snow
    return np.clip(both + 0.5, 0, 255).astype(np.uint8)


if __name__ == '__main__':
    began = time.time()
    for path, box in (('earth_map.jpg', (-180, -90, 180, 90, 8192, 4096)), ('earth_near.jpg', (-21, -8, 70, 75, 8190, 7470))):
        Image.fromarray(earth(*box)).save('films/pictures/' + path, quality=86, optimize=True, progressive=True)
        print(path, round(time.time() - began), 's')
