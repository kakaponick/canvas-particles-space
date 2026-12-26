"""Heights by a sweep in a frame's own view: each of its pixels one height, matched in all the others, smoothed semi-globally.
sweep.py <ref>...  -> /tmp/pacific/series/s<ref>.npz"""

import sys, json, time, numpy as np, cupy as cp
from series import *
from place import PANEL, WZ, WE, WN
from cupyx.scipy.ndimage import gaussian_filter as gf, map_coordinates as mc
from PIL import Image

C = json.load(open('/tmp/pacific/series/cams.json'))
g = C['g']
KEEP = [n for n in T if n != 2938]


def cam(n):
    at = C['att'][str(n)]
    t = T[n] + at[3]
    la, lo = orbit(47.7, -167.2, g[0], t)
    h = g[1] + g[2] * t
    ri, to, ah, u = [np.ravel(v) for v in camera(la, lo, *at[:3])]
    return dict(
        t=t, la=float(la), lo=float(lo), h=h, ri=cp.asarray(ri), to=cp.asarray(to), ah=cp.asarray(ah), u=cp.asarray(u), c=cp.asarray(u * (R + h))
    )


CAM = {n: cam(n) for n in T}


def undo(px, py):
    x = (px - W / 2 - g[13]) / g[3]
    y = (H / 2 + g[14] - py) / g[3]
    a, b = x, y
    for _ in range(8):
        q = a * a + b * b
        s = 1 + g[4] * q + g[5] * q * q + g[15] * q**3
        a, b = x / s, y / s
    return a, b


def ray(n, px, py):
    c = CAM[n]
    a, b = undo(px, py)
    v = c['ah'] + c['ri'] * a[..., None] + c['to'] * b[..., None]
    return v / cp.linalg.norm(v, axis=-1, keepdims=True)


def meet(n, v, h):
    c = CAM[n]
    b = v @ c['c']
    D = b * b - (c['c'] @ c['c']) + (R + h) ** 2
    s = -b - cp.sqrt(cp.maximum(D, 0))
    return c['c'] + v * s[..., None], D > 0, s


def moved(p, h, dt):
    """a cloud's place dt seconds on, by the wind at its height"""
    r = cp.linalg.norm(p, axis=-1, keepdims=True)
    u = p / r
    e = cp.stack([-u[..., 1], u[..., 0], 0 * u[..., 0]], -1)
    e /= cp.linalg.norm(e, axis=-1, keepdims=True)
    n = cp.cross(u, e)
    we, wn = (cp.interp(h, cp.asarray(WZ, float), cp.asarray(w)) if not np.isscalar(h) else np.interp(h, WZ, w) for w in (WE, WN))
    if not np.isscalar(h):
        we, wn = we[..., None], wn[..., None]
    q = p + (e * we + n * wn) * dt
    return q / cp.linalg.norm(q, axis=-1, keepdims=True) * r


def pixels(n, p):
    c = CAM[n]
    v = p - c['c']
    z = v @ c['ah']
    x = (v @ c['ri']) / z
    y = (v @ c['to']) / z
    q = x * x + y * y
    d = 1 + g[4] * q + g[5] * q * q + g[15] * q**3
    return W / 2 + g[13] + g[3] * x * d, H / 2 + g[14] - g[3] * y * d, z, q


def panel(n, px, py, more=70, dust=True):
    # the station's panel, and a speck on the sensor
    x0, x1, y1 = PANEL[n]
    return (px > x0 + (x1 - x0) * (py - 1400) / (y1 - 1400) + more) & (((px - DUST[0]) ** 2 + (py - DUST[1]) ** 2 > 48**2) | (not dust))


DUST = (4811, 3015)
IMG = {}


def image(n, s):
    if (n, s) not in IMG:
        b = cp.asarray(np.asarray(lin(n))[..., 1])
        IMG[n, s] = cp.log(gf(b, s) + 2e-3).astype('f')
    return IMG[n, s]


def way(c, P1, P2):
    out = cp.empty_like(c)
    p = c[0]
    out[0] = p
    for i in range(1, c.shape[0]):
        mn = p.min(-1, keepdims=True)
        q = cp.minimum(p, mn + P2)
        q[:, 1:] = cp.minimum(q[:, 1:], p[:, :-1] + P1)
        q[:, :-1] = cp.minimum(q[:, :-1], p[:, 1:] + P1)
        p = c[i] + q - mn
        out[i] = p
    return out


def sgm(cost, P1, P2):
    n, m, d = cost.shape
    tot = way(cost, P1, P2)
    tot += way(cost[::-1], P1, P2)[::-1]
    ct = cost.transpose(1, 0, 2)
    q = way(ct, P1, P2)
    q += way(ct[::-1], P1, P2)[::-1]
    tot += q.transpose(1, 0, 2)
    del q, ct
    for s in (1, -1):
        sk = cp.full((n, m + n, d), 1.0, 'f')
        for i in range(n):
            o = i if s > 0 else n - i
            sk[i, o : o + m] = cost[i]
        q = way(sk, P1, P2)
        q += way(sk[::-1], P1, P2)[::-1]
        for i in range(n):
            o = i if s > 0 else n - i
            tot[i] += q[i, o : o + m]
        del sk, q
    return tot


def matched(ref, PX, PY, V, hh, others, s1, s0, blur):
    """how well the frames agree at a height a pixel (a number, or one for each)"""
    p, hit, _ = meet(ref, V, hh)
    r0 = image(ref, blur)
    base = mc(r0, cp.stack([PY - 0.5, PX - 0.5]), order=1)
    good = panel(ref, PX, PY) & hit

    def even(v, ok):
        f = ok.astype('f')
        m = gf(f, s0) + 1e-3
        d = (v - gf(v * f, s0) / m) * f
        return d / cp.sqrt(gf(d * d, s0) / m + 3e-5)

    a = even(base, good)
    num = cp.zeros_like(a)
    den = cp.zeros_like(a)
    far = cp.linalg.norm(p - CAM[ref]['c'], axis=-1)
    for n in others:
        q = moved(p, hh, CAM[n]['t'] - CAM[ref]['t'])
        x, y, z, rr = pixels(n, q)
        far2 = cp.linalg.norm(q - CAM[n]['c'], axis=-1)
        ok = good & (z > 0) & (rr < 1.4) & (y > 2) & (y < H - 3) & (x < W - 3) & panel(n, x, y)
        w = ok * cp.minimum(1, (far / far2) ** 1.5)
        b = even(mc(image(n, blur), cp.stack([y - 0.5, x - 0.5]), order=1), ok)
        c = gf(a * b, s1)
        # one bad look (hidden behind a heap) does not weigh
        w = gf(w.astype('f'), s1)
        num += w * cp.maximum(c, -0.2)
        den += w
    return num / cp.maximum(den, 0.15), den, p


def sweep(ref, S=2, HS=np.arange(-0.2, 12.4, 0.12), s1=1.8, s0=6.0, P1=0.10, P2=0.9):
    ys = cp.arange(1640 if ref > 2940 else 1860, H - 4, S) + S / 2
    xs = cp.arange(900, W - 4, S) + S / 2
    PX, PY = cp.meshgrid(xs, ys)
    V = ray(ref, PX, PY)
    others = sorted((n for n in KEEP if n != ref and abs(T[n] - T[ref]) < 80), key=lambda n: abs(T[n] - T[ref]))[:7]
    vol = cp.zeros((*PX.shape, len(HS)), 'f')
    for k, h in enumerate(HS):
        vol[..., k], den, _ = matched(ref, PX, PY, V, float(h), others, s1, s0, S * 0.5)
    tot = sgm(1 - vol, P1, P2)
    k = cp.clip(tot.argmin(-1), 1, len(HS) - 2)[..., None]
    a, b, c = [cp.take_along_axis(tot, k + e, -1)[..., 0] for e in (-1, 0, 1)]
    del tot
    h = cp.asarray(HS)[k[..., 0]] + (HS[1] - HS[0]) * cp.clip(0.5 * (a - c) / cp.maximum(a - 2 * b + c, 1e-6), -0.5, 0.5)
    conf = cp.take_along_axis(vol, k, -1)[..., 0]
    return PX, PY, V, h, conf * (den > 0.3), others


def med(h, n):
    from cupyx.scipy.ndimage import median_filter

    return median_filter(h, n)


def finer(ref, PX0, PY0, h0, c0, y0):
    """again at the frame's own pixels, within 0.9 km of the first pass's evened heights"""
    ys = cp.arange(y0, H - 4) + 0.5
    xs = cp.arange(900, W - 4) + 0.5
    PX, PY = cp.meshgrid(xs, ys)
    V = ray(ref, PX, PY)
    b = med(h0, 9)
    base = mc(b, cp.stack([(PY - PY0[0, 0]) / 2, (PX - PX0[0, 0]) / 2]), order=1, mode='nearest')
    others = sorted((n for n in KEEP if n != ref and abs(T[n] - T[ref]) < 60), key=lambda n: abs(T[n] - T[ref]))[:6]
    OF = np.arange(-0.9, 0.91, 0.06)
    vol = cp.zeros((*PX.shape, len(OF)), 'f')
    for k, o in enumerate(OF):
        vol[..., k], den, _ = matched(ref, PX, PY, V, base + float(o), others, 2.4, 9.0, 0.7)
    # heights are smooth, not the offsets: the base has only wide steps
    tot = sgm(1 - vol, 0.05, 0.5)
    k = cp.clip(tot.argmin(-1), 1, len(OF) - 2)[..., None]
    a, b_, c = [cp.take_along_axis(tot, k + e, -1)[..., 0] for e in (-1, 0, 1)]
    del tot
    h = base + cp.asarray(OF)[k[..., 0]] + 0.06 * cp.clip(0.5 * (a - c) / cp.maximum(a - 2 * b_ + c, 1e-6), -0.5, 0.5)
    conf = cp.take_along_axis(vol, k, -1)[..., 0] * (den > 0.3)
    return PX, PY, h, conf


if __name__ == '__main__':
    for ref in map(int, sys.argv[1:]):
        t0 = time.time()
        PX, PY, V, h, conf, others = sweep(ref)
        a = time.time() - t0
        cp.get_default_memory_pool().free_all_blocks()
        y0 = 2000 if ref > 2940 else 2250
        fx, fy, fh, fc = finer(ref, PX, PY, h, conf, y0)
        np.savez(
            f'/tmp/pacific/series/s{ref}.npz',
            h=cp.asnumpy(med(h, 3)).astype('f'),
            conf=cp.asnumpy(conf).astype('f'),
            px=cp.asnumpy(PX[0]),
            py=cp.asnumpy(PY[:, 0]),
            fh=cp.asnumpy(fh).astype('f'),
            fc=cp.asnumpy(fc).astype('f'),
            fx=cp.asnumpy(fx[0]),
            fy=cp.asnumpy(fy[:, 0]),
        )
        print(ref, 'by', others, fh.shape, round(a, 1), round(time.time() - t0, 1), 's')
