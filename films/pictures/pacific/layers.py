"""The front's veil and the clouds under it, told apart by how they slide past each other between the frames: each frame's light is
the sum of a picture that lies on the higher layer's heights and one that lies on the lower one's. -> /tmp/pacific/series/layers.npz"""

from fuse import *

t0 = time.time()
z = np.load('/tmp/pacific/series/fuse.npz')
Z = cp.asarray(np.nan_to_num(z['z'], nan=0.0))
ok = cp.isfinite(cp.asarray(z['z']))
U = ups()
near = lambda a, km: gf(a, (km / KY, km / KX))
Q = 4
sm = lambda a: a[: ny // Q * Q, : nx // Q * Q].reshape(ny // Q, Q, nx // Q, Q).mean((1, 3))


def even(m, start):
    v, w = sm(Z * m), sm(m.astype('f'))
    o = start
    for km in (60, 25, 9):
        b = gf(w, (km / KY / Q, km / KX / Q))
        a = gf(v, (km / KY / Q, km / KX / Q)) / cp.maximum(b, 1e-6)
        s = cp.clip(b * 6, 0, 1)
        o = a * s + o * (1 - s)
    yy, xx = cp.meshgrid((cp.arange(ny) + 0.5) / Q - 0.5, (cp.arange(nx) + 0.5) / Q - 0.5, indexing='ij')
    return mc(o, cp.stack([yy, xx]), order=1, mode='nearest').astype('f')


hU = even(ok & (Z > 6) & (Z < 10.8), 9.0)
hL = even(ok & (Z <= 4.5) & (Z > -0.2), 1.5)
FR = [2942, 2941, 2940, 2939, 2937, 2936]


def onmap(p):
    r = cp.linalg.norm(p, axis=-1)
    la = cp.arcsin(p[..., 2] / r) / r_
    lo = cp.arctan2(p[..., 1], p[..., 0]) / r_
    return cp.stack([(BOX[3] - la) / NORTH - 0.5 - j0, (lo - BOX[0]) / EAST - 0.5 - i0]).astype('f')


def cross(n, h0, h1):
    """for every place at the heights h0: the frame's pixel, and where that sight meets the heights h1"""
    dt = CAM[n]['t'] - CAM[2941]['t']
    p = moved(U * (R + h0[..., None]), h0, dt)
    px, py, q, rr = pixels(n, p)
    good = (q > 0) & (rr < 1.62) & (py < 3709) & (px < 5565) & panel(n, px, py) & (py > 1800)
    c = CAM[n]['c']
    v = p - c
    far = cp.linalg.norm(v, axis=-1, keepdims=True)
    v = v / far
    rise = -(v * U).sum(-1)
    good &= rise > 0.12
    h = h1.copy()
    for _ in range(3):
        b = v @ c
        D = b * b - (c @ c) + (R + h) ** 2
        m = c + v * (-b - cp.sqrt(cp.maximum(D, 0)))[..., None]
        m = moved(m, h, -dt)
        at = onmap(m)
        h = mc(h1, at, order=1, mode='nearest')
    return px, py, good, at, (g[3] / far[..., 0]) ** 2 * rise


D = {}
for n in FR:
    a = cp.asarray(np.asarray(lin(n)) @ np.array([0.2126, 0.7152, 0.0722], 'f'))
    a = gf(a, 0.6) / E[n] * E[2941]
    for who, h0, h1 in (('U', hU, hL), ('L', hL, hU)):
        px, py, good, at, w = cross(n, h0, h1)
        x = (px - W / 2) / g[3]
        y = (py - H / 2) / g[3]
        v = mc(a, cp.stack([py - 0.5, px - 0.5]), order=1) * (1 + x * x + y * y) ** LENS
        f_ = good.astype('f')
        m = near(v * f_, 14.0) / cp.maximum(near(f_, 14.0), 1e-3)
        D[n, who] = (cp.where(good, v / cp.maximum(m, 1e-4) - 1, 0).astype('f'), f_ * cp.maximum(w, 0).astype('f') ** 0.7, at, m)
print('looks', round(time.time() - t0, 1))
u = cp.zeros((ny, nx), 'f')
l = cp.zeros_like(u)
for it in range(14):
    for who in ('L', 'U') if it else ('U', 'L'):
        num = den = 0
        other = u if who == 'L' else l
        for n in FR:
            v, w, at, _ = D[n, who]
            num = num + w * (v - mc(other, at, order=1, mode='constant'))
            den = den + w
        new = num / cp.maximum(den, 1e-9) * (den > 0)
        # what stays when there is but one look tells nothing
        if who == 'L':
            l = 0.5 * l + 0.5 * new
        else:
            u = 0.5 * u + 0.5 * new


def miss(us, ls):
    s = c = 0
    for n in FR:
        v, w, at, _ = D[n, 'U']
        r = v - us * u - ls * mc(l, at, order=1)
        s = s + w * r * r
        c = c + w
    return near(s, 4.0) / cp.maximum(near(c, 4.0), 1e-9)


full, noL, noU, no = miss(1, 1), miss(1, 0), miss(0, 1), miss(0, 0)
# how much of the unevenness each one tells, on the higher one's place
eu = cp.clip((noU - full) / cp.maximum(no, 1e-9), 0, 1)
el = cp.clip((noL - full) / cp.maximum(no, 1e-9), 0, 1)
num = den = 0
for n in FR:
    _, w, _, m = D[n, 'U']
    num = num + m * w
    den = den + w
np.savez(
    '/tmp/pacific/series/layers.npz',
    u=cp.asnumpy(u),
    l=cp.asnumpy(l),
    eu=cp.asnumpy(eu),
    el=cp.asnumpy(el),
    hU=cp.asnumpy(hU),
    hL=cp.asnumpy(hL),
    mean=cp.asnumpy(num / cp.maximum(den, 1e-9)),
)
print(ny, nx, round(time.time() - t0, 1), 's')
