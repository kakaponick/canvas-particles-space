"""A piece of the Earth's bare ground, as fine as a 4K frame shows it from the space station: a hundred metres a pixel.

  node scripts/pod.mjs run --pod <pod> --bare --with films/pictures/gibs.py --with films/pictures/earth_pieces.py --back films/pictures -- python3 films/pictures/fine_ground.py <place>

A place is `sinai`: Sinai, the Red Sea's head and the Nile from its delta to Aswan. It writes <place>_ground.jpg, the second `near`
of a globe whose first is the wider place's (`nile_ground.jpg`), and <place>_water.png, that piece's `water`, white where there is any,
and prints how the ground agrees with the wider one.

The fine shapes are the satellites Sentinel-2's (the European Union's Copernicus programme, its data free to use, change and sell with
the credit "Contains modified Copernicus Sentinel data 2021"), the light the ground sends back as Element 84 keeps it on Amazon's
open data (https://registry.opendata.aws/sentinel-2-l2a-cogs/). The colours are the wider picture's at the scale of ten
kilometres, so the piece's edge cannot be found in it. How the two are put together is told over each function below.

Every scene read is kept in the machine's temporary folder, 18 GB of them (a pod raised with `--disk 100`), so a second run
fetches none and takes two minutes, not seven.
"""
import json
import os
import shutil
import subprocess
import sys
import time
import urllib.request
from collections import defaultdict
from concurrent.futures import ProcessPoolExecutor, ThreadPoolExecutor
from datetime import datetime
from functools import lru_cache

import numpy as np
from earth_pieces import filled, onto
from gibs import KEPT, PRINTED, Image
from scipy.ndimage import binary_dilation, distance_transform_edt, gaussian_filter, maximum_filter

try:
    import rasterio
except ModuleNotFoundError:  # a rented pod has none
    subprocess.run([sys.executable, '-m', 'pip', 'install', '-q', '--break-system-packages', 'rasterio'], check=True)
    import rasterio
from rasterio.transform import from_bounds
from rasterio.vrt import WarpedVRT
from rasterio.warp import transform_bounds

os.environ.update(GDAL_DISABLE_READDIR_ON_OPEN='EMPTY_DIR', GDAL_HTTP_MAX_RETRY='6', GDAL_HTTP_RETRY_DELAY='1', AWS_NO_SIGN_REQUEST='YES')

PLACES = {
    # box: west, south, east, north; side: the picture's, pixels; wider: the ground it lies in and that one's box; days: the
    # weeks round `day`, that of the photograph whose light lies on it (nile_light.jpg), so the fields stand as they do there; looks: how many days of one pass a place is put together from
    'sinai': dict(box=(28.5, 23.5, 37.5, 31.5), side=8192, wider=('nile', (12, 14, 46, 46)), days=('2021-03-14', '2021-04-26'), day='2021-04-04', looks=4)
}
SEARCH = 'https://earth-search.aws.element84.com/v1/search'
BANDS = 'blue', 'green', 'red', 'nir'
# A camera takes green round 530 nanometres, Sentinel-2 at 560, its blue at 492 (gibs.py's TO_CAMERA is VIIRS's)
TO_CAMERA = (560 - 530) / (560 - 492)
# The scale at which the wider picture gives the colour: a bell so wide is ten kilometres across at half its height
BELL_KM = 4.2
# What is added to the light while the scenes are put together
UNDER = 0.02
# How far a coast's light runs into the wider picture's pixels beside it
MIXED_KM = 1.3
# From how much light over the open sea's, and up to how much, a bottom shows through the water
BOTTOM = 0.0012, 0.004
# How bright a shoal's brightest is, over the sea's light, for what lies three kilometres round it to be its slope
SHOAL = 0.005, 0.012
QUALITY = 92


# The disk or, where the machine has one, its memory's
ROOM = '/dev/shm' if os.path.isdir('/dev/shm') and shutil.disk_usage('/dev/shm').total > 24e9 else KEPT


def scenes(place):
    """The scenes the place is put together from: of each of the satellites' passes over each of their squares, 110 km wide, the
    clearest days, the nearer to the place's own day the better"""
    kept = os.path.join(KEPT, f'scenes_{place["box"]}_{place["days"]}.json')
    if not os.path.exists(kept):
        body = dict(collections=['sentinel-2-l2a'], bbox=place['box'], datetime='{}T00:00:00Z/{}T23:59:59Z'.format(*place['days']), limit=250, query={'eo:cloud_cover': {'lt': 8}})
        found = []
        while body:
            asked = urllib.request.Request(SEARCH, json.dumps(body).encode(), {'Content-Type': 'application/json'})
            answer = json.load(urllib.request.urlopen(asked, timeout=90))
            found += answer['features']
            body = next((link['body'] for link in answer.get('links', []) if link['rel'] == 'next'), None) if answer['features'] else None
        os.makedirs(KEPT, exist_ok=True)
        with open(kept, 'w') as file:
            json.dump(found, file)
    with open(kept) as file:
        found = json.load(file)
    day = datetime.fromisoformat(place['day'])
    passes = defaultdict(dict)
    for one in found:
        told = one['properties']
        # From its baseline 4 on the light is kept with a thousand over it, which Element 84 takes off and says so
        if told['s2:nodata_pixel_percentage'] > 97 or (float(told.get('s2:processing_baseline', 4)) >= 4 and not told.get('earthsearch:boa_offset_applied')):
            continue
        orbit = told['s2:product_uri'].split('_')[4]
        away = abs((datetime.fromisoformat(told['datetime'][:10]) - day).days)
        cost = told['eo:cloud_cover'] + told['s2:thin_cirrus_percentage'] + away / 12
        # One day's scene may be kept twice, worked out anew
        held = passes[told['grid:code'], orbit].get(told['datetime'][:10])
        if held is None or cost < held[0]:
            passes[told['grid:code'], orbit][told['datetime'][:10]] = cost, one
    return [one for days in passes.values() for _, one in sorted(days.values(), key=lambda pair: pair[0])[:place['looks']]]


def window(place, one):
    """The scene's piece of the place's grid, twice as fine as the picture: its first column and row, how wide and tall"""
    west, south, east, north = place['box']
    side = 2 * place['side']
    left, bottom, right, top = one['bbox']
    x0, x1 = [int(np.clip(round((edge - west) / (east - west) * side), 0, side)) for edge in (left, right)]
    y0, y1 = [int(np.clip(round((north - edge) / (north - south) * side), 0, side)) for edge in (top, bottom)]
    return x0, y0, x1 - x0, y1 - y0


def bounds(place, x, y, wide, tall):
    west, south, east, north = place['box']
    across, down = (east - west) / 2 / place['side'], (north - south) / 2 / place['side']
    return west + x * across, north - (y + tall) * down, west + (x + wide) * across, north - y * down


def read(job):
    """A scene of the place's grid, from its pictures of 40 metres a pixel: the share of the light sent back in blue, green, red and
    the near infrared in ten thousandths, and what the satellite's own makers took each pixel for"""
    place, one = job
    x, y, wide, tall = window(place, one)
    kept = os.path.join(KEPT, f'{one["id"]}_{place["side"]}.npy')
    if wide < 16 or tall < 16:
        return None
    if not os.path.exists(kept):
        out = np.zeros((5, tall, wide), np.uint16)

        def band(at):
            name = (*BANDS, 'scl')[at]
            # The first of a picture's smaller copies has half its pixels: 10 metres in a colour, 20 in what the pixels were taken for
            for wait in (2, 6, 20, 0):
                try:
                    with rasterio.open(one['assets'][name]['href'], OVERVIEW_LEVEL=0 if name == 'scl' else 1) as source:
                        with WarpedVRT(source, crs='EPSG:4326', transform=from_bounds(*bounds(place, x, y, wide, tall), wide, tall), width=wide, height=tall,
                                       resampling=rasterio.enums.Resampling.nearest if name == 'scl' else rasterio.enums.Resampling.cubic, nodata=0) as laid:
                            out[at] = laid.read(1)
                    return
                except rasterio.errors.RasterioError as error:
                    if not wait:
                        raise
                    print(one['id'], name, error)
                    time.sleep(wait)
        with ThreadPoolExecutor(5) as pool:
            list(pool.map(band, range(5)))
        np.save(f'{kept}.{os.getpid()}.npy', out)
        os.replace(f'{kept}.{os.getpid()}.npy', kept)
    return one['id'], kept, (x, y, wide, tall)


def printed(shares):
    """The light a globe reads out of a picture of these shares of the sunlight, blue, green and red, printed as NASA prints its
    own (`reflected` in gibs.py is the way back), the green a camera's"""
    light = (np.interp(shares / 1.1 * 255, PRINTED[1], PRINTED[0]) / 255).astype(np.float32) ** 2.2
    light[1] += TO_CAMERA * (light[0] - light[1])
    return light


@lru_cache(1)
def opened(name):
    """The wider place's pictures, the ground and the water"""
    return Image.open(f'films/pictures/{name}_ground.jpg').convert('RGB'), Image.open(f'films/pictures/{name}_water.png').getchannel(0)


def wider(place):
    """The wider picture over the place, as light, red, green and blue, its pixel in kilometres and how much of each is water"""
    name, (west, south, east, north) = place['wider']
    whole, wet_ = opened(name)
    a, b, c, d = place['box']
    cut = [(a - west) / (east - west) * whole.width, (north - d) / (north - south) * whole.height, (c - west) / (east - west) * whole.width, (north - b) / (north - south) * whole.height]
    small = place['side'] // 4
    piece = np.asarray(whole.resize((small, small), Image.Resampling.BICUBIC, box=cut), np.float32)
    water = np.asarray(wet_.resize((small, small), Image.Resampling.BICUBIC, box=cut), np.float32)
    return (piece / 255) ** 2.2, (d - b) * 111.2 / small, water / 255


def halved(values, times):
    """The mean of each square of `times` pixels"""
    tall, wide = (side // times * times for side in values.shape[-2:])
    return values[..., :tall, :wide].reshape(*values.shape[:-2], tall // times, times, wide // times, times).mean((-1, -3), dtype=np.float32)


def wet(green, near, mapped, beside):
    """How much of a pixel is water, from the shares of green and of the near infrared it sends back: water drinks the second. Two
    waters do not show so, and are told by the wider picture's own map: where the sun glints, both are white, and what is dark
    inside a sea (`mapped`) is water; by a bright steep shore the satellite's makers have taken the green away too, and what is
    all but black there (`beside`) is water"""
    dark = lambda least, most: np.clip((most - near) / (most - least), 0, 1)
    return np.maximum.reduce([np.clip((green / np.maximum(near, 1e-4) - 1) / 0.3, 0, 1) * dark(0.11, 0.15), mapped * dark(0.12, 0.16), beside * dark(0.05, 0.08)])


def smooth(low, high, values):
    share = np.clip((values - low) / (high - low), 0, 1)
    return share * share * (3 - 2 * share)


def worked(kept):
    """Where a scene brought to the wider picture's colours waits to be put together: all of them take as much room as the scenes do, so
    in the machine's memory where that has more of it than the disk"""
    return os.path.join(ROOM, os.path.basename(kept).replace('.npy', '_evened.npy'))


def evened(job):
    """One scene brought to the wider picture's colours at the scale of ten kilometres, so that scenes of other days and other
    passes meet without a line: as light times 20 000, with how much of each pixel is water, and what it weighs. Land is multiplied
    by what sets it right. Over water, dark as it is, the scenes part by the light of the haze and of the mirrored sky, so there
    it is added. A pixel weighs the less the nearer it is to the scene's own edge, five kilometres in, and next to nothing where a
    cloud or its shadow was found"""
    kept, (x, y, wide, tall), place = job
    raw = np.load(kept)
    shares = raw[:4].astype(np.float32) / 1e4
    # The satellite's makers take the light of bright ground off the water beside it, there more than all of its red
    there = raw[:4].max(0) > 0
    cloud = np.isin(raw[4], (3, 8, 9, 10))
    # On a grid of the wider picture's own fineness: eight of these pixels, begun where it begins
    step = 8
    pad = ((0, 0), (y % step, -(y + tall) % step), (x % step, -(x + wide) % step))
    lay = lambda values: halved(np.pad(values[None] if values.ndim == 2 else values, pad), step)
    light = printed(shares[:3])[::-1]
    coarse, km, mapped = wider(place)
    bell = BELL_KM / km
    top, left = y // step, x // step
    whole = lambda values: onto(values, values.shape[1] * step, values.shape[0] * step)[pad[1][0]:pad[1][0] + tall, pad[2][0]:pad[2][0] + wide]
    cut = np.s_[top:top + (y % step + tall + step - 1) // step, left:left + (x % step + wide + step - 1) // step]
    water = there * wet(shares[1], shares[3], (whole(mapped[cut]) > 0.97).astype(np.float32), (whole(maximum_filter(mapped, 3)[cut]) > 0.05).astype(np.float32))
    clear = gaussian_filter(binary_dilation(cloud[::4, ::4], iterations=4).astype(np.float32), 2)
    clear = onto(clear, wide, tall).clip(0, 1)
    changed = []
    for sort, kind in ((there & ~cloud & (water < 0.1), 'land'), (there & ~cloud & (water > 0.9), 'water')):
        held = lay(sort.astype(np.float32))[0]
        small = lay(light * sort) / np.maximum(held, 1e-6)
        goal = coarse[cut].transpose(2, 0, 1)
        other = lay((water > 0.1 if kind == 'land' else water < 0.9).astype(np.float32))[0]
        weight = held * (distance_transform_edt(other < (0.5 if kind == 'land' else 0.02)) * km > MIXED_KM)
        near = gaussian_filter(weight, bell)
        mean = lambda values: filled(gaussian_filter(values * weight, bell) / np.maximum(near, 1e-6), np.clip(near * 20, 0, 1))
        fine = [mean(goal[band]) / np.maximum(mean(small[band]), 1e-4) if kind == 'land' else mean(goal[band] - small[band]) for band in range(3)]
        if near.max() < 1e-3:
            fine = [np.full_like(near, kind == 'land')] * 3
        changed.append([whole(one) for one in fine])
    result = np.zeros((5, tall, wide), np.uint16)
    for band, (times, plus) in enumerate(zip(*changed)):
        # Kept a little over nothing, so that a sea's red, none in the mean, may stand under it
        result[band] = np.clip((light[band] * (times * (1 - water) + water) + plus * water + UNDER) * 2e4 + 0.5, 0, 65535)
    result[3] = water * 10000
    edge = distance_transform_edt(np.pad(lay(there.astype(np.float32))[0] > 0.99, 1)) [1:-1, 1:-1].astype(np.float32) * km / 5
    edge = whole(edge)
    result[4] = np.where(there, np.maximum(np.clip(edge, 0.002, 1) * np.maximum(1 - clear, 0.004) * 6e4, 1), 0)
    np.save(worked(kept), result)


def together(job):
    """One tile of the picture: of the days that saw a place those a fifth to three fifths of the way up by their blue, meaned, each
    by its weight. A cloud is brighter there than the ground, and what is darker still is a cloud's shadow"""
    files, (x, y, side) = job
    stack = []
    for kept, (left, top, wide, tall) in files:
        a, b, c, d = max(left, x), max(top, y), min(left + wide, x + side), min(top + tall, y + side)
        if a >= c or b >= d:
            continue
        piece = np.zeros((5, side, side), np.uint16)
        piece[:, b - y:d - y, a - x:c - x] = np.load(worked(kept), mmap_mode='r')[:, b - top:d - top, a - left:c - left]
        if piece[4].any():
            stack.append(piece)
    if not stack:
        return np.zeros((5, side // 2, side // 2), np.float32)
    stack = np.stack(stack)
    out = np.zeros((4, side, side), np.float32)
    seen = np.zeros((side, side), np.float32)
    for row in range(0, side, 128):
        some = stack[:, :, row:row + 128]
        order = np.argsort(np.where(some[:, 4] > 0, some[:, 2], 65535), 0, kind='stable')[:, None]
        some = np.take_along_axis(some, order, 0).astype(np.float32)
        weight = some[:, 4]
        total = weight.sum(0)
        up = np.cumsum(weight, 0) / np.maximum(total, 1)
        share = np.clip(np.minimum(up, 0.6) - np.maximum(up - weight / np.maximum(total, 1), 0.2), 0, 1) / 0.4
        out[:, row:row + 128] = (some[:, :4] * share[:, None]).sum(0)
        seen[row:row + 128] = total > 0
    # As the picture holds it, half so fine: the mean of the light, and the share of it that is water on most of the days
    return np.concatenate([halved(out[:3] / 2e4 - UNDER, 2), halved(np.stack([(out[3] > 5000).astype(np.float32), seen]), 2)])


def finished(name, place, out):
    """The picture out of what was put together. The land is brought to the wider picture's colours once more, as a whole. The open
    sea, which has no shape of its own, is the wider picture's, and of the fine one stands what is brighter: the bottom seen through
    the water, the less of it the fainter it shows. Waters too narrow for the wider picture are the fine one's whole"""
    coarse, km, _ = wider(place)
    coarse = coarse.transpose(2, 0, 1)
    side = place['side']
    water = halved(out[3], 4)
    fine = halved(out[:3], 4)
    away = lambda there: distance_transform_edt(there) * km
    dry = (away(water < 0.5) > MIXED_KM).astype(np.float32)
    held = gaussian_filter(dry, BELL_KM / km)
    gain = [filled(gaussian_filter(one * dry, BELL_KM / km) / np.maximum(gaussian_filter(own * dry, BELL_KM / km), 1e-4), np.clip(held * 20, 0, 1)) for one, own in zip(coarse, fine)]
    pure = away(water > 0.98) > MIXED_KM
    lies = (water > 0.5).astype(np.float32)
    shows = np.zeros_like(pure)
    # The second time the wider picture's own blurred shoals are left out of its sea
    for _ in range(2):
        deep = (pure & (away(~shows) > 1.5)).astype(np.float32)
        sea = np.stack([gaussian_filter(filled(one * deep, deep), 0.6 / km) for one in coarse])
        # What the bottom sends back over the sea's own light, green or blue, read off the water alone
        over = gaussian_filter((fine - sea)[1:].max(0) * lies, 0.25 / km) / np.maximum(gaussian_filter(lies, 0.25 / km), 1e-3)
        # Where two of the satellite's own strips meet there is a line as faint as a deep bottom, with no shoal by it
        shown = smooth(*BOTTOM, over) * smooth(*SHOAL, gaussian_filter(maximum_filter(over * lies, round(3 / km)), 1 / km))
        shows = shown > 0.1
    shown = np.maximum(shown, 1 - np.clip(gaussian_filter(pure.astype(np.float32), 2 / km) * 4, 0, 1))
    share = out[3] * (1 - onto(shown, side, side).clip(0, 1))
    light = np.stack([out[band] * (1 + (onto(gain[band], side, side) - 1) * (1 - out[3])) for band in range(3)])
    light = np.stack([one + share * (onto(own, side, side) - one) for one, own in zip(light, sea)], -1).clip(0, 1)
    Image.fromarray((light ** (1 / 2.2) * 255 + 0.5).astype(np.uint8)).save(f'films/pictures/{name}_ground.jpg', quality=QUALITY, optimize=True, progressive=True)
    Image.fromarray((out[3] * 255 + 0.5).astype(np.uint8)).save(f'films/pictures/{name}_water.png', optimize=True)
    mean = lambda values: gaussian_filter(values, BELL_KM / km).clip(0, 1) ** (1 / 2.2) * 255
    apart = np.abs(np.stack([mean(halved(light[..., band], 4)) - mean(coarse[band]) for band in range(3)]))
    rim = np.ones(water.shape, bool)
    rim[side // 120:-side // 120, side // 120:-side // 120] = False
    half, most, edge = [round(float(np.percentile(*one)), 1) for one in ((apart, 50), (apart, 99), (apart[:, rim], 99))]
    print(f'apart from the wider ground over ten km, levels of 255: half within {half}, 99 % within {most}, by the edge of the box {edge}')


def ground(name, place):
    began = time.time()
    told = lambda *words: print(f'{time.time() - began:.0f} s:', *words, flush=True)
    picked = scenes(place)
    told(len(picked), 'scenes of', len({one['properties']['grid:code'] for one in picked}), 'squares,', len({one['properties']['datetime'][:10] for one in picked}), 'days')
    with ProcessPoolExecutor(12) as pool:
        files = [one[1:] for one in pool.map(read, [(place, one) for one in picked]) if one]
        told('read')
        list(pool.map(evened, [(*one, place) for one in files]))
        told('evened')
        side, tile = 2 * place['side'], 2048
        spots = [(x, y, tile) for y in range(0, side, tile) for x in range(0, side, tile)]
        out = np.zeros((5, side // 2, side // 2), np.float32)
        for (x, y, _), piece in zip(spots, pool.map(together, [(files, spot) for spot in spots])):
            out[:, y // 2:(y + tile) // 2, x // 2:(x + tile) // 2] = piece
    for kept, _ in files:
        os.remove(worked(kept))
    told('put together; not seen:', round(100 * float((out[4] < 1).mean()), 3), '% of the box')
    finished(name, place, out)
    told('written')


if __name__ == '__main__':
    ground(sys.argv[1], PLACES[sys.argv[1]])
