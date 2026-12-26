"""The two layers' columns on the fine piece of the map, and the renderer's pictures of them with the satellite's round them"""

import io
from fuse import *
from light import light
from cupyx.scipy.ndimage import zoom

KP = 4
PART = 6.0
Q_ = int(os.environ.get('Q', '9'))


def near(a, km):
    return gf(a, (km / KY, km / KX))


def pool(a, n):
    return a.reshape(a.shape[0] // n, n, a.shape[1] // n, n).mean((1, 3))


def grown(a, size):
    return zoom(a, (size[0] / a.shape[0], size[1] / a.shape[1]), order=1, mode='nearest', grid_mode=True)


def g4(a, km):
    return gf(a, (km / KY / KP, km / KX / KP))


def ease(x):
    q = cp.clip(x, 0, 1)
    return q * q * (3 - 2 * q)


def filled(v, w):
    if min(v.shape) < 4 or v.shape[0] % 2 or v.shape[1] % 2:
        return cp.full_like(v, float((v * w).sum() / max(float(w.sum()), 1e-9)))
    four = lambda a: a[::2, ::2] + a[1::2, ::2] + a[::2, 1::2] + a[1::2, 1::2]
    held = four(w)
    half = filled(four(v * w) / cp.maximum(held, 1e-9), cp.minimum(held, 1))
    s = cp.minimum(w, 1)
    return v * s + grown(half, v.shape) * (1 - s)


def onfull(a, fill=0.0):
    o = cp.full((TALL, WIDE), fill, 'f')
    o[j0:j1, i0:i1] = a
    return o


def sunup(la, lo):
    """degrees the sun stands over places, at 2941's moment"""
    e, n, u = [np.ravel(v) for v in axes(np.array(47.695), np.array(-167.183))]
    v = (n * np.cos(114.9 * r_) + e * np.sin(114.9 * r_)) * np.cos(2.39 * r_) + u * np.sin(2.39 * r_)
    return cp.degrees(cp.arcsin(cp.cos(la * r_) * cp.cos(lo * r_) * v[0] + cp.cos(la * r_) * cp.sin(lo * r_) * v[1] + cp.sin(la * r_) * v[2])).astype(
        'f'
    )


def bounds(L, el, m, lo_, hi_):
    """by the sun's height: the light of what is darkest there, bare sea under its air, and of full cloud"""
    es = np.arange(-1.0, 22.0, 1.0)
    a, b = [], []
    for e in es:
        i = m & (abs(el - e) < 1.0)
        a.append(np.nan if int(i.sum()) < 3000 else float(cp.percentile(L[i][::7], lo_)))
        b.append(np.nan if int(i.sum()) < 3000 else float(cp.percentile(L[i][::7], hi_)))
    out = []
    for v in (a, b):
        v = np.log(np.maximum(np.array(v), 1e-5))
        k = np.isfinite(v)
        p = np.polyfit(es[k], v[k], 3)
        q = np.clip(es, es[k][0], es[k][-1])
        out.append(cp.exp(cp.interp(el, cp.asarray(es), cp.asarray(np.polyval(p, q)))).astype('f'))
    return out


def waves(shape, km0, km1, seed):
    """a rough field of waves from km0 to km1 long, as strong as wind makes them, its spread 1"""
    r = cp.fft.rfft2(cp.random.RandomState(seed).standard_normal(shape, dtype='f'))
    ky = cp.fft.fftfreq(shape[0], KY)[:, None]
    kx = cp.fft.rfftfreq(shape[1], KX)[None]
    k = cp.sqrt(kx * kx + ky * ky)
    r *= cp.where((k > 1 / km1) & (k < 1 / km0), cp.maximum(k, 1e-4) ** (-4 / 3), 0)
    o = cp.fft.irfft2(r, s=shape).astype('f')
    return o / o.std()


def beyond():
    """the same columns for the whole box out of GOES's picture of that minute"""
    q = np.load('/tmp/pacific/goes/box.npz')
    up = lambda a: grown(cp.asarray(a), (TALL, WIDE))
    vis = up(q['vis'])
    share = up(q['share'])
    la = BOX[3] - (cp.arange(TALL, dtype='f') + 0.5) * NORTH
    lo = BOX[0] + (cp.arange(WIDE, dtype='f') + 0.5) * EAST
    el = sunup(la[:, None], lo[None])
    low = (share < 0.1) & (el > 1.5)
    sea, full = bounds(vis, el, low, 3, 85)
    c = cp.clip((vis - sea) / cp.maximum(full - sea, 1e-3), 0, 1.4)
    lit = cp.clip((el - 1.5) / 3.0, 0, 1)
    m = near(vis, 14.0) + 0.3
    v = cp.where(el > 0.5, vis / m - 1, 0)
    rough = cp.sqrt(near(cp.clip(v - near(v, 5.0), -1, 1) ** 2, 7.0))
    # what its pixel is too wide to hold goes on as wind has it
    fine = waves((TALL, WIDE), 0.7, 3.2, 7) * rough * 0.8
    v = v * 1.3 + fine
    c = c + fine * cp.clip(c * 4, 0, 1) * 0.6
    heap = cp.clip((rough - 0.07) / 0.10, 0, 1)
    tU = share * (1.2 * (1 - heap) + 9 * heap) * cp.exp(cp.clip((1.2 + 1.6 * (1 - heap)) * v, -2, 1.2))
    tL = thickness(c * lit + (1 - lit) * (0.7 + fine)) * (1 - share)
    # toward the box's sides the clouds break up, and none ends at a line
    side = cp.minimum(cp.minimum(lo - BOX[0], BOX[2] - lo)[None], cp.minimum(BOX[3] - la, la - BOX[1])[:, None])
    gone = cp.clip(1 - (side - 0.3) / 3.2, 0, 1)
    wild = waves((TALL, WIDE), 2.0, 60.0, 11)
    holds = cp.clip(1.6 - 3.4 * gone + 0.5 * wild * (gone > 0), 0, 1)
    tU = tU * holds
    tL = tL * holds
    # low over the horizon a ray goes through a whole field of high cloud: what GOES's pixels break up is one sheet there
    ug = ups_box(la, lo)
    shield = cp.clip(grown(g4(pool(share, KP), 45.0), (TALL, WIDE)) * 2.2 - 0.25, 0, 1)
    off = cp.clip((ug - 9) / 3, 0, 1)
    tU = tU * (1 - off) + cp.maximum(cp.minimum(tU, 1.1), 0.6 * shield) * cp.exp(0.8 * cp.clip(v, -1, 1)) * off
    b = v - near(v, 5.0)
    return dict(tU=tU, tL=tL, aU=cp.clip(up(q['hU']), PART + 1, 11), aL=cp.clip(up(q['hL']), 0.5, 5.6), dU=0.35 * b * heap, dL=0.3 * b)


def ups_box(la, lo):
    """degrees of arc from under 2941 to a place of the box"""
    a = 47.695 * r_
    return cp.degrees(
        cp.arccos(cp.clip(cp.sin(a) * cp.sin(la[:, None] * r_) + cp.cos(a) * cp.cos(la[:, None] * r_) * cp.cos((lo[None] + 167.183) * r_), -1, 1))
    ).astype('f')


def thickness(c):
    return 25 * cp.clip(c, 0, 1.3) ** 2.1


def packed(a, thin, path):
    """the picture as a JPEG: a veil of a few levels of 255 all but as it is, or its blocks would show; the rest, `thin` false for its blocks of 8, as rough as before"""
    rough = io.BytesIO()
    Image.fromarray(a).save(rough, 'jpeg', qtables=[[Q_] * 64] * 2, subsampling=0)
    b = np.asarray(Image.open(rough))
    Image.fromarray(np.where(np.repeat(np.repeat(thin, 8, 0), 8, 1)[..., None], a, b)).save(
        path, qtables=[[Q_ // 3] * 64] * 2, subsampling=0, optimize=True
    )


def write(s, out='/tmp/pacific/maps'):
    """the renderer's two pictures of the whole box: s where the photographs saw, past that GOES and what far.py read of the photograph"""
    p = '/tmp/pacific/maps/beyond.npz'
    w = onfull(s['seen'])
    if not os.path.exists(p):
        o = beyond()
        o['far'] = cp.zeros((TALL, WIDE), 'f')
        np.savez(p, **{k: cp.asnumpy(v).astype(np.float16) for k, v in o.items()})
    o = {k: cp.asarray(v.astype('f')) for k, v in np.load(p).items()}

    def even(a, who):
        return g4(pool(onfull(s[a]) * w + o[a] * (1 - w), KP), 7.0)

    bU, bL = even('aU', 'U'), even('aL', 'L')
    evU, evL = [grown(b, (TALL, WIDE)) for b in (bU, bL)]
    # past the photographs the clouds go on as thick as the last of them were, and come to the satellite's own over some 200 km
    w4 = pool(w, KP)
    fade = cp.clip(g4(w4, 70.0) * 2.5, 0, 1)
    for k in ('tU', 'tL'):
        a_, b_ = g4(pool(onfull(s[k]) * w, KP), 18.0), g4(pool(o[k] * w, KP), 18.0)
        r = cp.clip((a_ + 0.05) / (b_ + 0.05), 0.25, 4.0)
        r = filled(cp.log(r), cp.clip(g4(w4, 18.0) * 2 - 0.3, 0, 1))
        o[k] = o[k] * cp.exp(grown(r * fade, (TALL, WIDE)) * (1 - o['far']))
    both = lambda k: onfull(s[k]) * w + o[k] * (1 - w)
    tU, tL = both('tU'), both('tL')
    dU = both('aU') + both('dU') - evU
    dL = both('aL') + both('dL') - evL
    # what lies under a cloud no light comes through is nobody's: the layers change places where the higher one is thin
    tL = tL / (1 + (tU / 3.0) ** 2)
    dU = dU * ease((tU - 1.2) / 3)
    t = cp.clip(tU + tL, 0, 150)
    S = tU / cp.maximum(tU + tL, 1e-3)
    d = cp.clip(dU * ease((S - 0.5) / 0.2) + dL * ease((0.5 - S) / 0.2), -1.5, 1.5)
    enc = lambda v: cp.asnumpy(cp.clip(v + 0.5, 0, 255)).astype(np.uint8)
    a = np.stack([enc(cp.log1p(t) / np.log(151) * 255), enc(S * 255), enc(127 * (1 + cp.sign(d) * cp.sqrt(abs(d) / 1.5)))], -1)
    os.makedirs(out, exist_ok=True)
    packed(a, cp.asnumpy(pool((t < 2.0) * (S > 0.4) * (t > 0.02), 8) > 0.2), out + '/pacific_clouds.jpg')
    print('the picture', round(os.path.getsize(out + '/pacific_clouds.jpg') / 1e6, 1), 'MB')
    rm = cp.sqrt(g4(pool(cp.where(S > 0.5, dU, 0) ** 2, KP), 8.0))
    foot = cp.maximum(bU - cp.clip(0.9 + 0.08 * g4(pool(tU, KP), 8.0) + 2.4 * rm, 0.9, 2.9), PART)
    Image.fromarray(np.stack([enc(grown(v, (TALL // 2, WIDE // 2)) / 16 * 255) for v in (bU, foot, bL)], -1)).save(
        out + '/pacific_heights.jpg', quality=93, subsampling=0
    )
    return a


def place(h):
    from sweep import pixels

    px, py, _, _ = pixels(2941, U_() * (R + h[..., None]))
    u = cp.clip(cp.nan_to_num((px - W / 2) / (W / 2)), -1.1, 1.1).astype('f')
    v = cp.clip(cp.nan_to_num((py - H / 2) / (H / 2)), -1.1, 1.1).astype('f')
    return cp.stack([cp.ones_like(u), u, v, u * u, u * v, v * v], -1)


def U_():
    return ups()


def surfaces(I, f, h, m):
    """the photograph was developed with its broad lights pressed (Camera Raw, Highlights -17) through a lens nobody corrected: how it stands to our light at bare sea and at a sheet of 7, smoothly over the frame.
    From the darkest and the lightest of every piece of some 50 km, the lower and the upper edge of what they say"""
    k = max(16, int(50 / KY))
    B = cp.asnumpy(place(h)[k // 2 :: k, k // 2 :: k])
    n0, n1 = B.shape[:2]
    pick = lambda v: cp.asnumpy(v)
    I_, f0, f1, m_ = [pick(v) for v in (I, f[0], f[4], m)]
    X, y0, y1 = [], [], []
    for i in range(n0):
        for j in range(n1):
            t = (slice(i * k, (i + 1) * k, 3), slice(j * k, (j + 1) * k, 3))
            q = m_[t]
            if q.mean() < 0.7:
                continue
            v = I_[t][q]
            X.append(B[i, j])
            y0.append(np.percentile(v, 3) - np.median(f0[t][q]))
            y1.append(np.percentile(v, 93) - np.median(f1[t][q]))
    X, y0, y1 = [np.array(v, float) for v in (X, y0, y1)]
    out = []
    for y, tau in ((y0, 0.2), (y1, 0.8)):
        c = np.zeros(6)
        c[0] = np.median(y)
        w = np.ones(len(y))
        for _ in range(60):
            e = y - X @ c
            w = np.where(e > 0, tau, 1 - tau) / np.maximum(abs(e), 0.02)
            c = np.linalg.solve((X * w[:, None]).T @ X + np.diag([1e-6, 2.0, 2.0, 8.0, 8.0, 8.0]), (X * w[:, None]).T @ y)
        out.append(c)
    print('pieces', len(y0))
    g_ = [(u, v) for v in (-0.1, 0.3, 0.8) for u in (-0.4, 0.1, 0.5, 0.85)]
    row = lambda u, v: np.array([1, u, v, u * u, u * v, v * v])
    for n, c in zip(('at bare sea', 'at a sheet of 7'), out):
        print('the photograph over ours', n, 'at', [(u, v, round(float(np.exp(row(u, v) @ c)), 2)) for u, v in g_])
    np.savez('/tmp/pacific/maps/cam.npz', c=np.array(out))
    return out


def truelight(I, h, f0=None, f1=None):
    """our light, in logarithms, for the photograph's I through the camera's curve at a place"""
    if f0 is None:
        F_ = cp.asarray(np.load('/tmp/pacific/maps/sheets.npz')['f'])
        at = cp.stack(cp.meshgrid(cp.arange(I.shape[0], dtype='f') / 8, cp.arange(I.shape[1], dtype='f') / 8, indexing='ij'))
        f0, f1 = [mc(F_[i], at, order=1, mode='nearest') for i in (0, 4)]
    c = np.load('/tmp/pacific/maps/cam.npz')['c']
    P_ = place(h)
    a, b = [(P_ @ cp.asarray(v, 'f')) for v in c]
    lo, hi = f0 + a, f1 + b
    hi = cp.maximum(hi, lo + 0.12)
    q = (I - lo) / (hi - lo)
    return cp.nan_to_num(f0 + q * cp.maximum(f1 - f0, 0.05)).astype('f')


def bythick(L, h, m):
    """the thickness a level sheet would need to shine as the photograph does there, sea and air under and over it told apart"""
    from refine import laid, ours, LUM
    from sheets import TS
    from camera import holds

    I = holds(cp.log(cp.maximum(L, 3e-4)), cp).astype('f')
    f = [gf(cp.log(cp.maximum(laid(gf(ours(f'/tmp/pacific/raw/sheet{i}.png'), (2, 2, 0)), h, False)[0] @ LUM, 1e-5)), 1.0) for i in range(len(TS))]
    for i in range(1, len(f)):
        f[i] = cp.maximum(f[i], f[i - 1] + 0.004)
    np.savez('/tmp/pacific/maps/sheets.npz', f=np.stack([cp.asnumpy(v[::8, ::8]) for v in f]))
    surfaces(I, f, h, m)
    I = truelight(I, h, f[0], f[4])
    lt = cp.log1p(cp.asarray(TS, 'f'))
    out = cp.zeros_like(I)
    for i in range(len(TS) - 1):
        a, b = f[i], f[i + 1]
        q = (I - a) / cp.maximum(b - a, 1e-3)
        out = cp.where(I > a, lt[i] + (lt[i + 1] - lt[i]) * cp.clip(q, 0, 1), out)
    return cp.expm1(out).astype('f')


KEYS = ('tU', 'tL', 'aU', 'aL', 'dU', 'dL', 'seen')
save = lambda s, p='/tmp/pacific/maps/state.npz': np.savez(p, **{k: cp.asnumpy(v).astype('f') for k, v in s.items()})
load = lambda p='/tmp/pacific/maps/state.npz': {k: cp.asarray(v) for k, v in np.load(p).items()}


def tilted():
    _U = ups()
    _v = CAM[2941]['c'] - _U * (R + 1.5)
    _v /= cp.linalg.norm(_v, axis=-1, keepdims=True)
    e_, n_, u_ = [np.ravel(v) for v in axes(np.array(47.695), np.array(-167.183))]
    _s = cp.asarray((n_ * np.cos(114.9 * r_) + e_ * np.sin(114.9 * r_)) * np.cos(2.39 * r_) + u_ * np.sin(2.39 * r_))
    _h = _v + _s
    tilt = cp.degrees(cp.arccos(cp.clip((_h * _U).sum(-1) / cp.linalg.norm(_h, axis=-1), -1, 1)))
    return tilt


def under(v, w, km=2.0):
    """what a logarithm of light seldom falls under within km: a veil's own, where bright heaps show through it"""
    return -cp.log(cp.maximum(near(cp.exp(-6 * v) * w, km) / cp.maximum(near(w, km), 1e-2), 1e-6)) / 6


def aloft(h):
    """the thickness of the high level sheet that shines as 2941 does between what is bright under it; and where that shines more than one of thickness 0.8 would"""
    from refine import laid, ours, photograph, unprinted, within, LUM
    from sheets import HIGH, scale, thick

    a, ok = laid(photograph(), h, True)
    w = near(ok.astype('f'), 0.6) > 0.97
    w = w.astype('f')
    of = lambda km, v: near(v * w, km) / cp.maximum(near(w, km), 1e-2)
    f = [cp.log(cp.maximum(laid(ours(f'/tmp/pacific/raw/{"high" if i else "sheet"}{i}.png'), h, False)[0] @ LUM, 1e-4)) for i in range(len(HIGH))]
    want = unprinted(cp.log(cp.maximum(a @ LUM, 1e-4)))
    over = ease((of(9.0, want - f[3]) + 0.02) / 0.15) * cp.clip(near(w, 9.0) * 3, 0, 1)
    x = thick(under(within(want, f[3], w, 6.0), w), f, HIGH)[0]
    x = x * w + scale(cp.float32(0.3)) * (1 - w)
    return cp.maximum(cp.exp(x) - 0.05, 0), over


def begin():
    q = np.load('/tmp/pacific/series/layers.npz')
    f = np.load('/tmp/pacific/series/fuse.npz')
    u, l, eu, el_, hU, hL = [cp.asarray(q[k]) for k in ('u', 'l', 'eu', 'el', 'hU', 'hL')]
    z = cp.asarray(f['z'])
    ok = cp.isfinite(z)
    z = cp.where(ok, z, 0)
    SIX = (2942, 2941, 2940, 2939, 2937, 2936)
    lit = cp.asarray(sum(f[f'w{n}'] for n in SIX)) > 0
    seen = cp.clip(near(lit.astype('f'), 14.0) * 2 - 1, 0, 1)
    edge = cp.minimum(cp.minimum(cp.arange(nx), nx - 1 - cp.arange(nx))[None] * KX, cp.minimum(cp.arange(ny), ny - 1 - cp.arange(ny))[:, None] * KY)
    seen = seen * cp.clip(edge / 60, 0, 1)
    far = cp.asarray(np.maximum.reduce([f[f'w{n}'] for n in SIX]))
    seen = seen * cp.clip((near(far, 6.0) - 0.18) / 0.3, 0, 1)
    a, b = near(eu, 3.0), near(el_, 3.0)
    V = cp.clip(b / cp.maximum(a + b, 0.05), 0.02, 1)
    high = ok & (z > PART) & (z < 10.8)
    share = lambda km: near(high.astype('f'), km) / cp.maximum(near(ok.astype('f'), km), 1e-3)
    # how much of the front is there: broad, for where it is thin its own light says how thin
    F = cp.clip(share(16.0) * 1.5 - 0.05, 0, 1)
    rough = cp.sqrt(near(u * u, 12.0))
    opaque = cp.clip((0.36 - near(V, 5.0)) / 0.2, 0, 1)
    heap = cp.clip((rough - 0.085) / 0.08, 0, 1) * opaque * F
    heap = heap * cp.clip(near(heap, 12.0) * 3 - 0.4, 0, 1)
    # a veil that shines more than a thin sheet can is no veil: it has a shape, and light on it. Near the Earth's edge none is told
    core = heap * (1 - ease((ups_box(cp.asarray(lat, 'f'), cp.asarray(lon, 'f')) - 6.5) / 2))
    # and what stands alone, some ten kilometres of it, is low heaps seen through the veil
    core = near(core * ease((near(core, 12.0) - 0.42) / 0.2), 3.0)
    sheer, over = aloft(hU)
    heap = cp.maximum(
        core, over * near(F * cp.clip((0.52 - V) / 0.3, 0, 1), 6.0) * (1 - ease((ups_box(cp.asarray(lat, 'f'), cp.asarray(lon, 'f')) - 6.5) / 2))
    )
    a, b = near(eu, 9.0), near(el_, 9.0)
    Vb = cp.clip(b / cp.maximum(a + b, 0.05), 0.02, 1)
    # a veil is what its light says, but for the light of what is seen through it
    thin = sheer * F * (1 - 0.5 * Vb)
    told = lambda m, h, km, r: near(cp.where(m, z - h, 0) * r, km) / (near(m * r, km) + 0.12)
    solid = cp.clip((rough - 0.05) / 0.08, 0, 1)
    sU = cp.clip(told(high, hU, 2.2, solid * opaque), -0.6, 0.6) * near(heap, 2.0)
    low = ok & (z <= 4.8)
    rl = cp.sqrt(near(l * l, 7.0))
    sL = cp.clip(told(low, hL, 2.2, cp.clip(rl / 0.12, 0.05, 1) * cp.clip(V * 2 - 0.5, 0, 1)), -0.8, 1.0)
    tU = thin * (1 - heap) + heap * 10 * cp.exp(cp.clip(1.1 * u + 0.5 * sU, -3, 1.6))
    band = u - near(u, 5.0)
    dU = sU + 0.4 * band * heap
    # the lower one by its light: between bare sea's and full cloud's at the same height of the sun; under the veil by its own waves
    col, _ = light(SIX)
    L = col @ cp.asarray([0.2126, 0.7152, 0.0722], 'f')
    el = sunup(cp.asarray(lat)[:, None], cp.asarray(lon)[None])
    clear = lit & (F < 0.05) & (z < 5.5)
    t0 = bythick(L, cp.clip(hL, 0.5, 5.6), clear & (tilted() > 24) & (el > 2.5) & (L < 0.7))
    c0 = (cp.clip(t0, 0, 25) / 25) ** (1 / 2.1)
    mean = (near(c0 * clear, 20.0) + 0.45 * 0.06) / (near(clear.astype('f'), 20.0) + 0.06)
    c1 = mean * (1 + 1.6 * l)
    g_ = cp.clip(1 - F * 3, 0, 1)
    c = c0 * g_ + c1 * (1 - g_)
    # where the sun is all but down the frames hold more noise than cloud
    dim = cp.clip((el - 1.5) / 3.0, 0, 1)
    c = c * dim + (1 - dim) * (0.7 + 0.8 * near(l, 1.2))
    dL_ = 0.15 + 0.85 * dim
    # where the sea mirrors the sun it is brighter than any cloud: GOES, which stands aside, tells the clouds there
    tilt = tilted()
    seen = seen * cp.clip((tilt - 11) / 6 + F * 2, 0, 1).astype('f')
    tL = thickness(cp.clip(c, 0, 1.4)) * (1 - 0.9 * opaque * F)
    dL = (sL + 0.3 * (l - near(l, 5.0))) * dL_
    s = dict(tU=tU, tL=tL, aU=cp.clip(hU, PART + 1, 11), aL=cp.clip(hL, 0.5, 5.6), dU=dU, dL=dL)
    # past where a pixel is a kilometre no two frames part the layers: far.py has it from there
    s['seen'] = seen * (1 - ease((ups_box(cp.asarray(lat, 'f'), cp.asarray(lon, 'f')) - 9.5) / 2.5))
    save(s)
    np.savez('/tmp/pacific/maps/about.npz', known=cp.asnumpy(seen), V=cp.asnumpy(V), F=cp.asnumpy(F), heap=cp.asnumpy(heap), core=cp.asnumpy(core))
    return s


if __name__ == '__main__':
    t0 = time.time()
    os.makedirs('/tmp/pacific/maps', exist_ok=True)
    os.path.exists('/tmp/pacific/maps/beyond.npz') and os.remove('/tmp/pacific/maps/beyond.npz')
    s = begin()
    a = write(s)
    for k in KEYS[:-1]:
        print(k, cp.percentile(s[k][s['seen'] > 0.9], cp.asarray([1, 25, 50, 75, 99])).round(2), end='; ')
    print(round(time.time() - t0, 1), 's')
