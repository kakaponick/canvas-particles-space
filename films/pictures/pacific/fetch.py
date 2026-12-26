"""The series at full size, from NASA -> /tmp/pacific/series"""

import io, os, sys, urllib.request
from concurrent.futures import ThreadPoolExecutor
from PIL import Image, ExifTags

os.makedirs('/tmp/pacific/series', exist_ok=True)
UA = {'User-Agent': 'Mozilla/5.0'}


def one(n):
    p = f'/tmp/pacific/series/{n}.jpg'
    said = []
    if not os.path.exists(p):
        for u in (
            f'https://images-assets.nasa.gov/image/iss064e00{n}/iss064e00{n}~orig.jpg',
            f'https://eol.jsc.nasa.gov/DatabaseImages/ESC/large/ISS064/ISS064-E-{n}.JPG',
            f'https://eol.jsc.nasa.gov/DatabaseImages/ESC/small/ISS064/ISS064-E-{n}.JPG',
        ):
            try:
                b = urllib.request.urlopen(urllib.request.Request(u, headers=UA), timeout=90).read()
                im = Image.open(io.BytesIO(b))
                im.load()
                open(p, 'wb').write(b)
                said.append('ok ' + u)
                break
            except Exception as e:
                said.append(f'{u}: {e}')
    im = Image.open(p)
    ex = im.getexif()
    sub = ex.get_ifd(0x8769)
    t = {
        ExifTags.TAGS.get(k, k): v
        for k, v in list(ex.items()) + list(sub.items())
        if ExifTags.TAGS.get(k, k)
        in (
            'Model',
            'DateTimeOriginal',
            'SubsecTimeOriginal',
            'ExposureTime',
            'FNumber',
            'ISOSpeedRatings',
            'FocalLength',
            'LensModel',
            'WhiteBalance',
            'ColorSpace',
            'Software',
            'PhotographicSensitivity',
        )
    }
    return n, im.size, os.path.getsize(p), said, t


with ThreadPoolExecutor(6) as pool:
    for r in pool.map(one, range(2932, 2943)):
        print(*r)
