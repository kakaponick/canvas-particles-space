"""Two pieces of the Earth as a film's globe takes them apart: its clouds, the bare ground under them and its water.

  node scripts/pod.mjs run --pod <pod> --bare --with films/pictures/gibs.py --back films/pictures -- python3 films/pictures/earth_pieces.py <place> <part>...

A place is `pacific`, what the photograph ISS064-E-2941 looks at on 1 November 2020 at 18:14 UTC, or `nile`, Africa's north-east
and the Mediterranean on 3 April 2025, the day of earth_map.jpg. The parts, each a picture of the place's whole box, north up:

  water    <place>_water.png     red where there is water, green the wind over it, a share of WINDIEST: `sea`'s `src`
  ground   <place>_ground.jpg    the ground without a cloud, in the colours of earth_map.jpg: a globe's `near`
  clouds   <place>_clouds.jpg    red how thick the clouds are to light, ln(1 + t) / ln(151), green what share of it stands in the
                                 higher layer, blue how far a top lifts off its layer's even one: `clouds`' `src`
           <place>_heights.jpg   red the higher layer's even tops, green its foot, blue the lower one's even tops, a full colour
                                 16 km: `clouds`' `heights`

Clouds that look smeared on the globe are looked at here first, in each satellite's own picture of the day beside the others': one that
saw the place from the edge of its pass tells it three times as coarse, and its next pass begins there with a cut. `passes` says whose is used.

The Pacific's clouds are measured from the photographs themselves, by pacific_clouds.py.

`ground` reads the water and `clouds` the ground, so they go in the order `water ground clouds`. What each is made of is told
over its own function below.
"""
import io
import os
import sys
import time
from concurrent.futures import ProcessPoolExecutor, ThreadPoolExecutor
from datetime import date, timedelta

import numpy as np
from gibs import KEPT, Image, as_measured, as_seen, fetched, measured, native, picture, reflected
from scipy.ndimage import gaussian_filter, percentile_filter

COLOUR = '{}_CorrectedReflectance_TrueColor'
THICKNESS = '{}_Cloud_Optical_Thickness', 'MODIS_VIIRS_Cloud_Optical_Thickness'
TOPS = '{}_Cloud_Top_Height_Day', 'MODIS_VIIRS_Cloud_Top_Height'
CIRRUS = 'VIIRS_SNPP_Cirrus_Reflectance_VIS_NIR', 'VIIRS_Cirrus_Reflectance'
WINDS = 'AMSRU2_Wind_Speed_{}', 'AMSR_Wind_Speed'
THICKEST = 150
WHITE_KM = 16
WINDIEST = 25
# The finest a layer is kept at, degrees a pixel: the colours' 250 m, the measured clouds' 1 km
FINE = 360 / 163840
COARSE = 4 * FINE

PLACES = {
    # box: west, south, east, north; size: the clouds' picture, wide and tall; day: the clouds' own; passes: what tells them, from the
    # west to the east: a satellite, how many degrees the high clouds had gone east by then since the place's hour, and which of its
    # own passes over the box it is, the westmost 0. ground: its
    # picture's size, the days round the place's own it is put together from and the satellites
    'pacific': dict(box=(-172, 36.5, -138, 64.5), size=(8192, 8192), day='2020-11-01',
                    ground=(4096, 4096), days=(-24, 10), by=('VIIRS_SNPP', 'VIIRS_NOAA20')),
    'nile': dict(box=(12, 14, 46, 46), size=(8192, 8192), day='2025-04-03',
                 passes=(('VIIRS_SNPP', 0, 0), ('VIIRS_NOAA20', 0, 1), ('VIIRS_SNPP', 0, 1), ('VIIRS_NOAA20', 0, 2)),
                 ground=(8192, 8192), days=(-22, 23), by=('VIIRS_SNPP', 'VIIRS_NOAA20')),
}
# Where a satellite's own passes meet, a cut through the clouds: down the latitudes, the longitude of the westmost one in the box. The
# next lies a turn of the Earth under one orbit farther east
SEAMS = {
    ('nile', 'VIIRS_SNPP'): ((46, 18.2), (42, 19.4), (36, 21.6), (34, 22.3), (30, 23.3), (28, 24), (22, 25.3), (14, 27)),
    ('nile', 'VIIRS_NOAA20'): ((46, 12.2), (40, 13.6), (35, 15.6), (32, 16.5), (30, 17.2), (24, 18.9), (20, 19.9), (14, 21.6)),
}
ORBIT = 25.2
# How far east of its box a place is read, so that what is moved west into it is there
BEYOND = 4


def filled(values, weight):
    """`values` where they weigh, going over smoothly to the mean of what lies nearest where they do not: halved again and again
    until every pixel holds something, then laid back, the finer over the coarser"""
    tall, wide = values.shape
    if min(tall, wide) < 4:
        return np.full_like(values, (values * weight).sum() / max(weight.sum(), 1e-9))
    if tall % 2 or wide % 2:
        pad = ((0, tall % 2), (0, wide % 2))
        return filled(np.pad(values, pad, 'edge'), np.pad(weight, pad, 'edge'))[:tall, :wide]
    four = lambda a: a[::2, ::2] + a[1::2, ::2] + a[::2, 1::2] + a[1::2, 1::2]
    held = four(weight)
    half = filled(four(values * weight) / np.maximum(held, 1e-9), np.minimum(held, 1))
    share = np.minimum(weight, 1)
    return (values * share + onto(half, wide, tall) * (1 - share)).astype(np.float32)


def onto(values, wide, tall):
    """A picture of numbers at another size: the mean of what a pixel holds, or smooth between its own"""
    image = Image.fromarray(values.astype(np.float32), 'F')
    return np.asarray(image.resize((wide, tall), Image.Resampling.BOX if wide < values.shape[1] else Image.Resampling.BICUBIC))


def line(one, two, gone):
    """The share of a place told by the second of two passes, on the measured clouds' grid: the first one's west of a line and the
    second's east of it. The line runs down between the first one's seam on the east and the second one's on the west, in the middle two
    fifths of the way, for toward the edge of what it sees a satellite's pixel grows to three times as long and smears a cloud: there
    where the two are most alike, and near the seam of the one that came nearer to the place's hour
    (`gone`, how far each had to be carried back), so that it tells the more of the place"""
    tall, wide = one['bright'].shape
    # A step of a kilometre in the tops counts as a tenth of the sunlight, twice the thickness as much
    apart = np.abs(one['bright'] - two['bright']) + np.abs(one['tops'] - two['tops']) / 10 + np.abs(one['thick'] - two['thick']) / 7
    apart = gaussian_filter(apart, 3) + 0.02
    if gone[0] != gone[1]:
        apart += 0.06 * COARSE * np.clip(two['west'] if gone[1] < gone[0] else one['east'], 0, 1e4)
    clear = 0.3 * (one['east'] + two['west'])
    # The more the farther out of it, so a line whose way lies past the box runs down the box's side
    apart = apart + 1e3 * (np.maximum(clear - one['east'], 0) + np.maximum(clear - two['west'], 0))
    # The way down that costs least, three places aside a row at most
    cost = apart.copy()
    for row in range(1, tall):
        above = np.pad(cost[row - 1], 3, constant_values=1e12)
        cost[row] += np.min([above[k:k + wide] for k in range(7)], 0)
    at = int(cost[-1].argmin())
    share = np.zeros((tall, wide), np.float32)
    for row in range(tall - 1, -1, -1):
        share[row, at:] = 1
        if row:
            low = max(at - 3, 0)
            at = low + int(cost[row - 1, low:at + 4].argmin())
    return share


def back(tops, gone):
    """How far east of each place of the box the cloud stands in the pass that was over it at the place's hour, degrees, on the
    measured clouds' grid: the high ones `gone`, the low ones not at all, from one to the other over so wide a way that no line is
    torn or laid over itself"""
    high = np.clip((tops - 3) / 4, 0, 1)
    # A front goes with its thin edge: what lies within half a degree of high cloud moves with it
    high = np.clip(gaussian_filter(high * high * (3 - 2 * high), 0.6 / COARSE) * 2.2, 0, 1)
    high = gaussian_filter(high, 0.8 * gone / COARSE) * gone
    if not gone:
        return high
    out = high.copy()
    for _ in range(20):
        out = taken(high, out / COARSE)
    return out


def taken(values, along):
    """`values` read `along` pixels to the east of each place, a line at a time; past the last one, the last one"""
    tall, wide = along.shape
    at = np.clip(np.arange(wide)[None] + along, 0, values.shape[1] - 1.001)
    low = at.astype(np.int64)
    share = (at - low).astype(np.float32)
    return np.take_along_axis(values, low, 1) * (1 - share) + np.take_along_axis(values, low + 1, 1) * share


def nearest(values, along):
    at = np.clip(np.arange(along.shape[1])[None] + np.rint(along).astype(np.int64), 0, values.shape[1] - 1)
    return np.take_along_axis(values, at, 1)


def height(t, ice):
    """How tall a cloud of the thickness `t` stands, km: of droplets, or a share of `ice`"""
    return 0.082 * np.sqrt(np.maximum(t, 0)) * (1 - ice) + 0.3 * t * ice


def seen(name, place, satellite, gone):
    """What one pass tells of the place's clouds: `depth`, ln(1 + t) at the picture's size, and on the measured clouds' grid the
    brightness, the tops in km, what of the thickness is known, whether it saw the place, and where on the grid each place of it was
    seen"""
    west, south, east, north = box = place['box']
    size = place['size']
    wider = (west, south, east + BEYOND, north)
    fine = round((east - west) / FINE), round((north - south) / FINE)
    coarse = round((east - west) / COARSE), round((north - south) / COARSE)
    more = round(BEYOND / FINE), round(BEYOND / COARSE)
    thick, tops = [measured(layer.format(satellite), scale, place['day'], wider, coarse[0] + more[1], coarse[1]) for layer, scale in (THICKNESS, TOPS)]
    tops = tops / 1000
    # A top lower than a cloud so thick can stand is no height: a fog's, or none was found
    tops[tops < 0.3 + height(np.nan_to_num(thick), 0)] = np.nan
    told = ~np.isnan(tops)
    low = told & (tops < 4)
    whole = filled(np.where(told, tops, 0), told.astype(np.float32))
    under = filled(np.where(low, tops, 0), low.astype(np.float32))
    # A thick cloud whose top was not found is of the low ones: a high one is cold, and found
    whole = np.where(~told & (np.nan_to_num(thick) > 3), under, whole)
    along = back(whole, gone)[:, :coarse[0]] / COARSE
    here = np.arange(coarse[0])[None] + along
    thick, tops, told = nearest(thick, along), taken(whole, along), nearest(told, along)
    along = onto(along, *fine) * (COARSE / FINE)
    light = reflected(native(COLOUR.format(satellite), place['day'], wider, fine[0] + more[0], fine[1])[..., 1:])
    light = np.stack([onto(taken(light[..., band], along), *size) for band in (0, 1)], -1)
    del along
    try:
        under = np.asarray(Image.open(f'films/pictures/{name}_ground.jpg').resize(size, Image.Resampling.BICUBIC))
        under = reflected((as_measured(under) + 0.5).astype(np.uint8)[..., 1:])
    except FileNotFoundError:
        print('no picture of the ground yet: a dark sea stands in for it')
        under = np.full((1, 1, 2), 0.03, np.float32)
    bright = onto(light[..., 0], *coarse)
    blind = gaussian_filter((onto(light.max(-1), *coarse) < 0.002).astype(np.float32), 6) > 0.1
    thrown = np.clip(((light - under) / np.maximum(1 - 2 * under + light * under, 0.05)).min(2), 0, 0.93)
    del light, under
    # A top found with no thickness, in light as faint as a haze's, is no word of a cloud
    thrown -= hazy(name, thrown, ~np.isnan(thick) | (told & (onto(thrown, *coarse) > 0.08)))
    # The picture's own noise is no cloud
    thrown *= np.clip((thrown - 0.012) / 0.02, 0, 1)
    shape = np.log1p(10 * thrown / (1 - thrown))
    del thrown
    thick = np.log1p(thick)
    own = onto(shape, *coarse)
    known = ~np.isnan(thick) & (own > 0.05)
    near = 1.5 / 111.2 / COARSE
    weight = gaussian_filter(known.astype(np.float32), near)
    ratio = gaussian_filter(np.where(known, thick, 0), near) / np.maximum(gaussian_filter(np.where(known, own, 0), near), 1e-3)
    ratio = filled(np.where(weight > 0.02, ratio, 0), np.clip(weight * 2, 0, 1) * (weight > 0.02))
    depth = np.minimum(shape * onto(np.clip(ratio, 0.3, 3), *size), np.log1p(THICKEST))
    print(satellite, 'measured: thickness', round(100 * (~np.isnan(thick)).mean()), '%, tops', round(100 * told.mean()), '% of the box; thickness over 1 km against the measured, the means\' ratio',
          round(float(np.expm1(onto(depth, *coarse))[known].mean() / np.expm1(thick)[known].mean()), 3))
    return dict(depth=depth, bright=bright, tops=tops, thick=np.nan_to_num(thick), blind=blind, here=here)


def swath(one, name, place, satellite, which):
    """The satellite's pass `which` over the box, 0 the westmost: what it tells, and how far its seams stand to the west and to the east
    of each place, in the measured clouds' pixels"""
    west, south, east, north = place['box']
    here = one['here']
    down = np.array(sorted(SEAMS[name, satellite]))
    first = np.interp(north - (np.arange(len(here)) + 0.5) * COARSE, down[:, 0], down[:, 1])[:, None]
    sides = [(first + ORBIT * k - west) / COARSE for k in (which - 1, which)]
    return dict(one, west=here - sides[0] if which else np.full_like(here, 1e4), east=sides[1] - here)


def hazy(name, thrown, told):
    """What of the light thrown back over the bare ground is no cloud: dust, haze, the sun's glint and snow fallen since. Over land it is
    all that lies past 8 km from what the satellite found to be a cloud (`told`). Over the sea it is what is alike for 40 km round,
    so that the small clouds which stand out of it stay, the less of it the more of that round is cloud. Water narrower than some
    5 km, and the last of the sea by a coast, count as land: there a pixel's shift from day to day looks like a cloud"""
    tall, wide = thrown.shape
    small = wide // 16, tall // 16
    coarse = told.shape[::-1]
    wet = onto(np.asarray(Image.open(f'films/pictures/{name}_water.png').getchannel(0), np.float32) / 255, *coarse)
    sea = np.clip(gaussian_filter(wet, 4) * 5 - 4, 0, 1)
    dark = onto(gaussian_filter(percentile_filter(onto(thrown, *small), 20, 7), 3) + 0.01, *coarse)
    told = told.astype(np.float32)
    over_sea = dark * np.clip(1.25 - 1.5 * gaussian_filter(told, 20), 0, 1)
    over_land = 1 - np.clip(gaussian_filter(told, 7) * 2.5, 0, 1)
    sea = onto(sea, wide, tall).clip(0, 1)
    return np.minimum(thrown, onto(over_sea, wide, tall)) * sea + thrown * onto(over_land, wide, tall).clip(0, 1) * (1 - sea)


# The two layers a column is held in (src/lib/globe_clouds.ts): the height that parts them, and the most a top stands over its layer's
# even one or under it, km
PART = 6
LIFT = 1.5


def eased(x):
    x = np.clip(x, 0, 1)
    return x * x * (3 - 2 * x)


def lifted(d):
    """A lift in km as the picture holds it: 127 for none, the root of its share of LIFT to either side"""
    return 127 * (1 + np.sign(d) * np.sqrt(np.minimum(abs(d) / LIFT, 1)))


def kept(thick, share, lift, tops, foot, under, path):
    """The renderer's two pictures of a place's clouds. `thick` to light, the higher layer's `share` of it and the `lift` of its tops, on
    the fine grid; the higher layer's even tops and foot and the lower one's even tops, km, on a coarser one. The lift asks for
    fine steps, for at a low sun some metres of it show: every colour of the first is pressed as gently as its light"""
    first = np.stack([np.log1p(np.clip(thick, 0, THICKEST)) / np.log1p(THICKEST) * 255, share * 255, lifted(lift)], -1)
    Image.fromarray(np.clip(first + 0.5, 0, 255).astype(np.uint8)).save(f'{path}_clouds.jpg', qtables=[[9] * 64] * 2, subsampling=0, optimize=True)
    second = np.stack([tops, foot, under], -1) / WHITE_KM * 255
    Image.fromarray(np.clip(second + 0.5, 0, 255).astype(np.uint8)).save(f'{path}_heights.jpg', quality=93, subsampling=0, optimize=True)


def layered(name, depth, tops, high, tall_km):
    """A place's columns as the satellite tells them, one thickness and one top each, in two layers: `depth`, ln(1 + t); the `tops`, km,
    and the share of the thickness in `high` ice, none under a high top where it was not measured, both at half its size;
    `tall_km`, the box from north to south. A layer's even top is the mean of its own within some 8 km, and goes on past
    them to the next ones'"""
    half = tops.shape[::-1]
    km = tall_km / half[1]
    cloud = np.clip(np.expm1(onto(depth, *half)) / 0.3, 0, 1)
    above = eased((tops - PART + 0.4) / 0.8)
    # Told or not, a thick cloud high up is the higher layer's whole; a thin one has what the light at 1.38 microns gives it
    told = np.clip((high - 0.02) / 0.98, 0, 1)
    share = told * (1 - above) + above * np.maximum(told, 1 - eased((told - 0.3) / 0.3))
    even = []
    for weight, bare, low, high_ in ((cloud * above, 9, PART + 1, 12), (cloud * (1 - above), 1.5, 0.5, PART - 0.4)):
        weight = weight.astype(np.float32)
        held = gaussian_filter(weight, 8 / km)
        mean = gaussian_filter(tops * weight, 8 / km) / np.maximum(held, 1e-4)
        even.append(np.clip(filled(np.where(held > 0.01, mean, bare).astype(np.float32), np.clip(held * 4, 0, 1) ** 2), low, high_))
    lift = np.clip((tops - even[0]) * eased((share - 0.5) / 0.2) + (tops - even[1]) * eased((0.5 - share) / 0.2), -LIFT, LIFT) * cloud
    foot = np.maximum(even[0] - np.clip(0.9 + 0.12 * gaussian_filter(np.expm1(onto(depth, *half)) * share, 8 / km), 0.9, 2.6), PART)
    whole = depth.shape[::-1]
    kept(np.expm1(depth), onto(share.astype(np.float32), *whole).clip(0, 1), onto(lift.astype(np.float32), *whole), even[0], foot, even[1], f'films/pictures/{name}')


def clouds(name, place):
    """The clouds' fine shape is their brightness on the satellite's 250 m picture, its scale the thickness measured in the same pass
    at 1 km:
    - the share of light a cloud throws back, R, is what the picture has over the ground under it, R = (S - A) / (1 - 2A + S A)
      for the light S seen and the ground's A, in the darker of the green and the blue, where sand is;
    - a cloud that takes no light throws back R = k t / (1 + k t) at the thickness t, k a tenth (the two-stream law, forward throw
      0.85), and round each place the measured thickness over this one's, both spread over 1.5 km, sets it right.
    Where a pass came by later than another, its clouds are carried back (`back`) by the degrees PLACES gives beside it.
    The tops are the satellite's, VIIRS's at 1 km and MODIS's at 5. The feet no satellite sees: they stand under the tops by how much
    water so thick a cloud holds (`height`). A cloud of droplets rises by the law of a parcel that cools as it climbs, 82 m times the
    root of its thickness (Wood 2006, drops of 12 microns, 2 g/m^3 more for each km), an ice cloud is taken to hold 0.06 g/m^3 in crystals of 30
    microns, a middle one, 0.3 km for each unit of thickness; between them the tops from 4 to 7 km go over from one to
    the other. The same law gives the tops their shape finer than they were measured: where a cloud is thicker than round it, it
    stands so much higher.
    What of a column stands in high ice is told by the light at 1.38 microns, which the water vapour under it takes whole: SNPP's
    picture of it, R = k t / (1 + k t) again.
    `layered` parts the columns into the renderer's two layers."""
    west, south, east, north = box = place['box']
    coarse = round((east - west) / COARSE), round((north - south) / COARSE)
    names = place['passes']
    gone_by = {by: gone for by, gone, _ in names}
    with ThreadPoolExecutor(4) as pool:
        told = dict(zip(gone_by, pool.map(lambda by: seen(name, place, by, gone_by[by]), gone_by)))
    passes = [swath(told[by], name, place, by, which) for by, _, which in names]
    lines = [line(one, two, (a[1], b[1])) for one, two, a, b in zip(passes, passes[1:], names, names[1:])]
    # A line never runs east of the next one
    for k in range(len(lines) - 1, 0, -1):
        lines[k - 1] = np.maximum(lines[k - 1], lines[k])
    shares = [a - b for a, b in zip([np.ones_like(lines[0]), *lines], [*lines, np.zeros_like(lines[0])])]
    # What one never saw is the next one's before it, which did
    for k in range(len(shares) - 1, -1, -1):
        lost = shares[k] * passes[k]['blind']
        shares[k] -= lost
        shares[k - 1 if k else 1] += lost
    soft = [gaussian_filter(share, 4) for share in shares]
    # The tops part more than the light does, so they go over from one to the other in some 80 km
    softer = [gaussian_filter(share, 40) for share in shares]
    depth = sum(one['depth'] * onto(share, *place['size']) for one, share in zip(passes, soft))
    depth = np.clip(depth, 0, np.log1p(THICKEST))
    half = place['size'][0] // 2, place['size'][1] // 2
    tops = sum(gaussian_filter(one['tops'], 6 if by.startswith('MODIS') else 1) * share for one, share, (by, *_) in zip(passes, softer, place['passes']))
    tops = np.clip(onto(tops, *half), 0.4, WHITE_KM)
    at = np.expm1(onto(depth, *half))
    ice = np.clip((tops - 4) / 3, 0, 1)
    # As coarse as the tops were measured
    pixel = (north - south) / half[1] * 111.2
    broad = [gaussian_filter(at, 7 / pixel), gaussian_filter(at, 1.2 / pixel)]
    modis = onto(sum((share for share, (by, *_) in zip(softer, place['passes']) if by.startswith('MODIS')), np.zeros_like(soft[0])), *half).clip(0, 1)
    smooth = height(broad[0] * modis + broad[1] * (1 - modis), ice)
    feet = np.clip(tops - np.maximum(smooth, 0.08), 0.15, None)
    tops = np.clip(tops + np.clip(height(at, ice) - smooth, -1.5, 1.5) * (1 - 0.7 * ice), feet + 0.05, WHITE_KM)
    # SNPP's own way back to the place's hour is the high clouds'
    gone = gone_by['VIIRS_SNPP']
    veil = measured(*CIRRUS, place['day'], (west + gone, south, east + gone, north), *coarse)
    known = ~np.isnan(veil)
    # The layer's own dark: half of the box has no high cloud
    dark = np.nanmedian(veil) if known.any() else 0
    veil = gaussian_filter(np.where(known, veil - dark, 0).clip(0), 1).clip(0, 0.9)
    high = onto(10 * veil / (1 - veil), *half) / np.maximum(gaussian_filter(at, 1.2 / pixel), 0.3)
    high = np.where(onto(known.astype(np.float32), *half) > 0.5, np.clip(high, 1 / 255, 1), 0) * (tops > 0.4)
    print('shares of the box:', *[f'{by} {share.mean():.2f}' for (by, *_), share in zip(names, shares)])
    print('high ice: known', round(100 * known.mean()), '% of the box, its dark', round(float(dark), 3))
    layered(name, depth, tops, high.astype(np.float32), (north - south) * 111.2)


def cleared(job):
    """One tile of the ground: of every day's look at a place those a sixth to two fifths of the way up by their blue, meaned. A
    cloud is brighter there than any ground but snow, and what is darker still is mostly a cloud's shadow. Where those still part
    from the darkest ones by more than a ground's own changes do, most days were cloudy, and the darkest ones stand"""
    box, wide, tall, days, by = job
    looks = np.stack([picture(COLOUR.format(name), day, box, wide, tall) for day in days for name in by])
    out = np.zeros((tall, wide, 3), np.float32)
    rank = np.arange(len(looks))[:, None, None]
    for top in range(0, tall, 64):
        some = looks[:, top:top + 64]
        seen = some.max(-1) > 3
        order = np.argsort(np.where(seen, some[..., 2], 255).astype(np.uint8), 0, kind='stable')
        some = np.take_along_axis(some, order[..., None], 0)
        many = seen.sum(0)
        dark, clear = [(some * within).sum(0) / within.sum(0) for within in (
            ((rank >= np.floor(many * low)) & (rank < np.maximum(np.ceil(many * high), 1)))[..., None] for low, high in ((0.03, 0.12), (0.16, 0.4)))]
        cloudy = np.clip((clear - dark)[..., 2:] / 16 - 0.8, 0, 1)
        out[top:top + 64] = clear * (1 - cloudy) + dark * cloudy
    return out


def ground(name, place):
    """The bare ground: the clear days of weeks round the place's day, from both satellites. The open sea, which has no shape of its
    own but wears what haze is left, is its darker places' colour, spread over tens of kilometres; the coasts' waters stay. From all of
    the water the haze's own light is taken off"""
    west, south, east, north = place['box']
    wide, tall = place['ground']
    middle = date.fromisoformat(place['day'])
    days = [str(middle + timedelta(days=n)) for n in range(*place['days'])]
    across, down = (east - west) / wide, (north - south) / tall
    side = 1024
    places = [(x, y, min(side, wide - x), min(side, tall - y)) for y in range(0, tall, side) for x in range(0, wide, side)]
    jobs = [((west + x * across, north - (y + h) * down, west + (x + w) * across, north - y * down), w, h, days, place['by']) for x, y, w, h in places]
    kept = os.path.join(KEPT, f'{name}_{wide}_{tall}_{days[0]}_{days[-1]}.npy')
    if os.path.exists(kept):
        out = np.load(kept)
    else:
        out = np.zeros((tall, wide, 3), np.float32)
        with ProcessPoolExecutor() as pool:
            for (x, y, w, h), piece in zip(places, pool.map(cleared, jobs)):
                out[y:y + h, x:x + w] = piece
        np.save(kept, out)
    # In blocks of some 6 km
    block = max(round(6 / 111.2 / down), 1)
    small = -(-wide // block), -(-tall // block)
    wet = onto(np.asarray(Image.open(f'films/pictures/{name}_water.png').getchannel(0).resize((wide, tall), Image.Resampling.BOX), np.float32) / 255, *small)
    open_ = wet > 0.995
    sea = np.stack([filled(gaussian_filter(filled(percentile_filter(np.where(open_, one, 255), 20, 9), open_.astype(np.float32)), 4), np.ones(open_.shape, np.float32))
                    for one in (onto(out[..., band], *small) for band in range(3))], -1)
    # Weeks of cloud leave some over a stormy sea: no place of it is brighter than the darkest in some 300 km by more than a little
    least = np.stack([gaussian_filter(percentile_filter(np.where(open_, sea[..., band], 255), 8, 49), 8) for band in range(3)], -1)
    sea = np.minimum(sea, least + 3)
    far = np.clip(gaussian_filter(open_.astype(np.float32), 2.5) * 4 - 3, 0, 1)
    share = onto(far, wide, tall)[..., None].clip(0, 1)
    out = out * (1 - share) + np.stack([onto(sea[..., band], wide, tall) for band in range(3)], -1) * share
    # Water sends no red back: what the open sea has of it is haze and the mirrored sky, white, and the globe lays its own on. It is
    # taken off all three colours, of the light as the globe reads it, over every water, the coasts' silt staying
    # Read off the seas alone, 50 km of water round a place: a lake's block holds its shores' light
    broad = open_ & (gaussian_filter(open_.astype(np.float32), 4) > 0.8)
    white = onto(filled((sea[..., 0] / 255) ** 2.2, broad.astype(np.float32)), wide, tall)[..., None]
    white = white * np.asarray(Image.open(f'films/pictures/{name}_water.png').getchannel(0).resize((wide, tall), Image.Resampling.BOX), np.float32)[..., None] / 255
    # A lake far from the sea has no more haze than it has red
    light = (out / 255) ** 2.2
    out = np.maximum(light - np.minimum(white, light[..., :1]), 0) ** (1 / 2.2) * 255
    Image.fromarray(np.clip(as_seen(out) + 0.5, 0, 255).astype(np.uint8)).save(f'films/pictures/{name}_ground.jpg', quality=86, optimize=True, progressive=True)


def water(name, place):
    """The water as MODIS and the shuttle's radar mapped it at 250 m (MOD44W), its coast smoothed over a pixel, and the wind over it as
    AMSR2 measured it that day, 10 km a pixel: the mean of its passes at half past one by day and by night, where it saw the sea"""
    west, south, east, north = box = place['box']
    fine = round((east - west) / FINE), round((north - south) / FINE)
    size = tuple(min(side, 8192) for side in fine)
    wet = ~np.isnan(measured('MODIS_Water_Mask', 'MODIS_Water_Mask', '', box, *fine))
    # Sixteen shades: a coast's soft edge asks no more, and the file goes by half
    red = (onto(wet.astype(np.float32), *size) * 15 + 0.5).astype(np.uint8) * 17
    wide, tall = round((east - west) * 10), round((north - south) * 10)
    looks = np.stack([measured(WINDS[0].format(part), WINDS[1], place['day'], box, wide, tall) for part in ('Day', 'Night')])
    # Land is painted as if a wind blew there
    known = ~np.isnan(looks) & (onto(wet.astype(np.float32), wide, tall) > 0.99)
    wind = np.where(known, looks, 0).sum(0) / np.maximum(known.sum(0), 1)
    print('wind: known over', round(100 * known.any(0).mean()), '% of the box, m/s:', np.percentile(wind[known.any(0)], [5, 50, 95]).round(1))
    wind = gaussian_filter(filled(wind.astype(np.float32), known.any(0).astype(np.float32)), 1.5)
    green = (np.clip(onto(wind, *size) / WINDIEST, 0, 1) * 255 + 0.5).astype(np.uint8)
    Image.fromarray(np.stack([red, green, np.zeros_like(red)], -1)).save(f'films/pictures/{name}_water.png', optimize=True)


if __name__ == '__main__':
    began = time.time()
    if 'clouds' in sys.argv[2:] and 'passes' not in PLACES[sys.argv[1]]:
        sys.exit(f'the clouds of `{sys.argv[1]}` are made by films/pictures/{sys.argv[1]}_clouds.py')
    for part in sys.argv[2:]:
        dict(ground=ground, water=water, clouds=clouds)[part](sys.argv[1], PLACES[sys.argv[1]])
        print(sys.argv[1], part, round(time.time() - began), 's')
