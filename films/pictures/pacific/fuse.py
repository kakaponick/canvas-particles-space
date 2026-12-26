"""The sweeps laid on the map's own grid: heights of the uppermost cloud, and each frame's light on them.
-> /tmp/pacific/series/fuse.npz"""

import sys, json, time, numpy as np, cupy as cp, os
from sweep import *
from place import BOX, WIDE, TALL, EAST, NORTH

FINE = (-168.0, 42.5, -142.0, 58.0)
# what the lens takes off its axis, on the photograph's own light: nobody took it back when it was developed (its XMP), and bare sea shows it
LENS = 2.0
i0, i1 = [round((x - BOX[0]) / EAST / 8) * 8 for x in FINE[::2]]
j0, j1 = [round((BOX[3] - y) / NORTH / 8) * 8 for y in (FINE[3], FINE[1])]
nx, ny = i1 - i0, j1 - j0
lon = BOX[0] + (i0 + np.arange(nx) + 0.5) * EAST
lat = BOX[3] - (j0 + np.arange(ny) + 0.5) * NORTH
KX = EAST * 111.19 * np.cos(49.5 * r_)
KY = NORTH * 111.19


def ups(dtype='f'):
    LO, LA = cp.meshgrid(cp.asarray(lon), cp.asarray(lat))
    a, o = LA * r_, LO * r_
    return cp.stack([cp.cos(a) * cp.cos(o), cp.cos(a) * cp.sin(o), cp.sin(a)], -1).astype(dtype)


if __name__ == '__main__':
    t0 = time.time()
    U = ups()
    top = cp.full((ny, nx), -9.0, 'f')
    wbest = cp.zeros((ny, nx), 'f')
    acc = cp.zeros((ny, nx), 'f')
    ws = cp.zeros((ny, nx), 'f')
    refs = [n for n in (2942, 2941, 2940, 2937, 2935) if os.path.exists(f'/tmp/pacific/series/s{n}.npz')]
    laid = {}
    for n in refs:
        z = np.load(f'/tmp/pacific/series/s{n}.npz')
        h = med(cp.asarray(z['fh']), 5)
        c = cp.asarray(z['fc'])
        x0, y0 = float(z['fx'][0]), float(z['fy'][0])
        hc = cp.asarray(z['h'])
        xc, yc = float(z['px'][0]), float(z['py'][0])
        cc = cp.asarray(z['conf'])

        def Hr(px, py):
            fine = mc(h, cp.stack([py - y0, px - x0]), order=1, mode='nearest')
            wide = mc(hc, cp.stack([(py - yc) / 2, (px - xc) / 2]), order=1, mode='nearest')
            s = cp.clip((py - y0 - 20) / 40, 0, 1)
            return fine * s + wide * (1 - s)

        found = cp.full((ny, nx), -9.0, 'f')
        before = None
        HS = np.arange(12.2, -0.5, -0.15)
        for q in HS:
            p = moved(U * (R + q), float(q), CAM[n]['t'] - CAM[2941]['t'])
            px, py, zz, rr = pixels(n, p)
            ok = (zz > 0) & (rr < 1.62) & (py < 3709) & (px < 5565) & panel(n, px, py) & (py > yc)
            d = cp.where(ok, Hr(px, py) - q, -99.0)
            if before is not None:
                hit = (found < -5) & (d >= 0) & (before < 0) & (before > -50)
                s = before / (before - d - 1e-6)
                found = cp.where(hit, (q + 0.15) - 0.15 * s, found)
            before = d
        p = moved(U * (R + found[..., None]), found, CAM[n]['t'] - CAM[2941]['t'])
        px, py, zz, rr = pixels(n, p)
        v = CAM[n]['c'] - p
        far = cp.linalg.norm(v, axis=-1)
        rise = (v * U).sum(-1) / far
        gsd = far / g[3] / cp.maximum(rise, 0.05) ** 0.5
        w = cp.where(found > -5, 1 / gsd**2, 0)
        laid[n] = (cp.asnumpy(found), cp.asnumpy(w))
        print(n, 'covers', round(float((found > -5).mean()), 3), round(time.time() - t0, 1))
    # the best look leads; those within 0.8 km of it are meaned with it
    F = np.stack([laid[n][0] for n in refs])
    Wt = np.stack([laid[n][1] for n in refs])
    k = Wt.argmax(0)
    lead = np.take_along_axis(F, k[None], 0)[0]
    w = Wt * (abs(F - lead) < 0.8)
    z = (F * w).sum(0) / np.maximum(w.sum(0), 1e-9)
    z = np.where(w.sum(0) > 0, z, np.nan).astype('f')
    # light: each frame's three colours at the heights, for one exposure
    zz = cp.asarray(np.nan_to_num(z, nan=2.0))
    out = {}
    for n in (2942, 2941, 2940, 2939, 2937, 2936):
        p = moved(U * (R + zz[..., None]), zz, CAM[n]['t'] - CAM[2941]['t'])
        px, py, q, rr = pixels(n, p)
        ok = (q > 0) & (rr < 1.62) & (py < 3709) & (px < 5565) & panel(n, px, py) & (py > 1700)
        v = CAM[n]['c'] - p
        far = cp.linalg.norm(v, axis=-1)
        rise = (v * U).sum(-1) / far
        ok &= rise > 0.06
        col = (
            cp.stack(
                [cp.where(ok, mc(gf(cp.asarray(np.asarray(lin(n))[..., b]), 0.6), cp.stack([py - 0.5, px - 0.5]), order=1), 0) for b in range(3)], -1
            )
            / E[n]
            * E[2941]
            * (1 + rr)[..., None] ** LENS
        )
        out[f'c{n}'] = cp.asnumpy(col).astype(np.float16)
        out[f'w{n}'] = cp.asnumpy(cp.where(ok, (g[3] / far) ** 2 * rise, 0)).astype('f')
    np.savez('/tmp/pacific/series/fuse.npz', z=z, lat=lat, lon=lon, **out)
    print('laid', round(time.time() - t0, 1))
    print(round(time.time() - t0, 1), 's')
