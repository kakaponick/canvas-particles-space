"""GOES-17 at 18:10 over the place, from NOAA's open bucket: how high the clouds stand, how bright they are and how the wind carries them, each cloud at its true
place, the slant it was seen at undone -> /tmp/pacific/goes/grid.npz, the heights the cameras lean on; /tmp/pacific/goes/box.npz, the maps' whole box at 2941's moment
"""

import glob, os, re, urllib.request
from concurrent.futures import ThreadPoolExecutor
import h5py, numpy as np
from scipy.ndimage import gaussian_filter
from place import BOX, WZ, WE, WN

BUCKET = 'https://noaa-goes17.s3.amazonaws.com/'
r_ = np.pi / 180
# the satellite's grid is an ellipsoid's, seen from over 137 W
Req, Rpol, Hs, L0 = 6378.137, 6356.75231414, 42164.16, -137.0
get = lambda u: urllib.request.urlopen(u, timeout=60).read()


def fetch():
    os.makedirs('/tmp/pacific/goes', exist_ok=True)

    def listed(p):
        return re.findall(r'<Key>([^<]+)</Key>', get(BUCKET + '?list-type=2&prefix=' + p).decode())

    want = [k for p in ('ABI-L2-ACHAF/2020/306/18/', 'ABI-L1b-RadF/2020/306/18/OR_ABI-L1b-RadF-M6C02') for k in listed(p) if '_s20203061810' in k]

    def one(k):
        p = '/tmp/pacific/goes/' + k.split('/')[-1]
        if not os.path.exists(p):
            b = get(BUCKET + k)
            open(p, 'wb').write(b)
        return p, os.path.getsize(p) // 1000

    with ThreadPoolExecutor(4) as pool:
        for r in pool.map(one, want):
            print(*r, 'kB')


def scan(la, lo, h):
    """the angles the satellite sees a place h km up at"""
    a = np.arctan((Rpol / Req) ** 2 * np.tan(la * r_))
    rc = Rpol / np.sqrt(1 - (1 - (Rpol / Req) ** 2) * np.cos(a) ** 2) + h
    sx = Hs - rc * np.cos(a) * np.cos((lo - L0) * r_)
    sy = -rc * np.cos(a) * np.sin((lo - L0) * r_)
    sz = rc * np.sin(a)
    return np.arcsin(-sy / np.sqrt(sx * sx + sy * sy + sz * sz)), np.arctan(sz / sx)


def load(pattern, var, LA, LO):
    f = h5py.File(glob.glob('/tmp/pacific/goes/' + pattern)[0])
    axis = lambda k: f[k][:] * f[k].attrs['scale_factor'][0] + f[k].attrs['add_offset'][0]
    x, y = axis('x'), axis('y')
    X, Y = scan(LA[::20, ::20], LO[::20, ::20], 0)
    i0, i1 = np.searchsorted(-y, [-Y.max() - 0.002, -Y.min() + 0.002])
    j0, j1 = np.searchsorted(x, [X.min() - 0.002, X.max() + 0.002])
    d = f[var]
    raw = d[i0:i1, j0:j1]
    fill = d.attrs['_FillValue'][0]
    if d.attrs.get('_Unsigned', b'false') in (b'true', 'true'):
        raw = raw.astype(np.uint16 if raw.dtype.itemsize == 2 else np.uint8)
        fill = np.array([fill]).astype(raw.dtype)[0]
    v = raw.astype(np.float32)
    v[raw == fill] = np.nan
    return x[j0:j1], y[i0:i1], v * d.attrs['scale_factor'][0] + d.attrs['add_offset'][0]


def at(g, la, lo, h, smooth):
    x, y, v = g
    X, Y = scan(la, lo, h)
    j = (X - x[0]) / (x[1] - x[0])
    i = (Y - y[0]) / (y[1] - y[0])
    if not smooth:
        return v[np.clip(np.rint(i).astype(int), 0, v.shape[0] - 1), np.clip(np.rint(j).astype(int), 0, v.shape[1] - 1)]
    i = np.clip(i, 0, v.shape[0] - 1.001)
    j = np.clip(j, 0, v.shape[1] - 1.001)
    a, b = i.astype(int), j.astype(int)
    p, q = i - a, j - b
    return v[a, b] * (1 - p) * (1 - q) + v[a + 1, b] * p * (1 - q) + v[a, b + 1] * (1 - p) * q + v[a + 1, b + 1] * p * q


def tops(west, south, east, north, step, every, near):
    """the heights of the tops at their true places: of those that land on a place the highest hides the rest"""
    lon = np.arange(west + step / 2, east, step)
    lat = np.arange(north - step / 2, south, -step)
    LO, LA = np.meshgrid(lon, lat)
    g = load('*ACHAF*', 'HT', LA, LO)
    best = np.full(LO.shape, np.nan, np.float32)
    for h in np.arange(0, 14, every):
        v = at(g, LA, LO, h, False) / 1000
        ok = abs(v - h) < near
        best = np.where(ok, np.where(np.isnan(best), v, np.maximum(best, v)), best)
    return lon, lat, LO, LA, best


if __name__ == '__main__':
    fetch()
    lon, lat, LO, LA, best = tops(-172.0, 40.0, -140.0, 60.0, 0.02, 0.25, 0.6)
    np.savez('/tmp/pacific/goes/grid.npz', lat=lat, lon=lon, height=best)
    print('heights known', np.isfinite(best).mean().round(2))
    lon, lat, LO, LA, best = tops(*map(float, BOX), 0.01, 0.3, 0.7)
    k = np.isfinite(best)
    f_ = np.float32

    def even(m, s):
        w = gaussian_filter(m.astype(f_), s)
        return gaussian_filter(np.where(m, best, 0), s) / np.maximum(w, 1e-3), w

    hi = k & (best > 6)
    (hU, wU), (hL, wL) = even(hi, 12), even(k & ~hi, 12)
    share = np.clip(gaussian_filter(hi.astype(f_), 4) / np.maximum(gaussian_filter(k.astype(f_), 4), 0.05) * 2 - 0.5, 0, 1)
    hU = np.where(wU > 0.02, hU, 8.5)
    hL = np.where(wL > 0.02, hL, 1.5)
    H = np.where(share > 0.5, hU, hL)
    # each at the height of what is seen there, and where the wind took it in the 175 seconds after the scan came by
    we, wn = np.interp(H, WZ, WE) * 175, np.interp(H, WZ, WN) * 175
    vis = at(load('*C02*', 'Rad', LA, LO), LA - wn / 111.19, LO - we / (111.19 * np.cos(LA * r_)), H, True)
    np.savez('/tmp/pacific/goes/box.npz', vis=np.nan_to_num(vis).astype('f'), share=share.astype('f'), hU=hU.astype('f'), hL=hL.astype('f'))
    print('the high clouds\' share', share.mean().round(2))
