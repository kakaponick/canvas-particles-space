"""refine.py <raw frame> [step]: our frame of 2941's pose and the photograph laid on the measured heights, and the heights and the
thicknesses set right by what differs. With step 0 it only tells"""

from state import *
from sheets import HIGH, TS, scale, slope
import math
from PIL import Image as Im


def toward():
    e, n, u = [np.ravel(v) for v in axes(np.array(47.695), np.array(-167.183))]
    s = (n * np.cos(114.9 * r_) + e * np.sin(114.9 * r_)) * np.cos(2.39 * r_) + u * np.sin(2.39 * r_)
    s = cp.asarray(s)
    E_ = cp.stack([-U[..., 1], U[..., 0], 0 * U[..., 0]], -1)
    E_ /= cp.linalg.norm(E_, axis=-1, keepdims=True)
    N_ = cp.cross(U, E_)
    a, b = (E_ @ s), (N_ @ s)
    q = cp.sqrt(a * a + b * b)
    return (a / q).astype('f'), (b / q).astype('f'), (U @ s).astype('f')


U = ups()


def ours(path):
    a = np.asarray(Im.open(path).convert('RGB')).astype('f') / 255
    p = np.maximum(a, 0) ** 2.2
    return cp.asarray((np.where(p > 0.5, 0.5 * (1 - np.log(np.maximum(2 * (1 - p), 1e-3))), p) / 0.25).astype('f'))


LUM = cp.asarray([0.2126, 0.7152, 0.0722], 'f')


def photograph(sharp=0.0):
    """2941's light without the two specks on its sensor, each filled by what lies round it; sharp a blur, pixels"""
    a = cp.asarray(np.asarray(lin(2941)))
    for x, y in (DUST, (3143, 1783)):
        s = (slice(y - 90, y + 90), slice(x - 90, x + 90))
        j, i = cp.meshgrid(cp.arange(-90, 90), cp.arange(-90, 90), indexing='ij')
        far = cp.sqrt(i * i + j * j).astype('f')
        w = (far > 30).astype('f')
        fill = cp.stack([gf(a[s][..., c] * w, 14) / cp.maximum(gf(w, 14), 1e-3) for c in range(3)], -1)
        q = ease((far - 26) / 14)[..., None]
        a[s] = a[s] * q + fill * (1 - q)
    return cp.stack([gf(a[..., c], sharp) for c in range(3)], -1) if sharp else a


def laid(img, h, photo, U=U, least=0.12):
    """the light of a picture of 2941 on places h km up, and which are seen, the sight no nearer the level than least"""
    p = U * (R + h[..., None])
    px, py, q, rr = pixels(2941, p)
    v = CAM[2941]['c'] - p
    far = cp.linalg.norm(v, axis=-1)
    rise = (v * U).sum(-1) / far
    good = (q > 0) & (rr < 1.62) & (py < 3709) & (px < 5565) & (px > 5) & panel(2941, px, py, dust=False) & (rise > least)
    if not photo:
        z = (p - CAM[2941]['c']) @ CAM[2941]['ah']
        x = ((p - CAM[2941]['c']) @ CAM[2941]['ri']) / z
        y = ((p - CAM[2941]['c']) @ CAM[2941]['to']) / z
        k = img.shape[1] / 5568
        good &= (abs(x * g[3]) < 2780) & (abs(y * g[3]) < 1852)
        px, py = (2784 + x * g[3]) * k, (1856 - y * g[3]) * k
        fall = 1
    else:
        x = (px - W / 2) / g[3]
        y = (py - H / 2) / g[3]
        fall = (1 + x * x + y * y) ** LENS
    return cp.stack([mc(img[..., c], cp.stack([py - 0.5, px - 0.5]), order=1) * fall for c in range(3)], -1), good


def unprinted(l, contrast=1.45, exposed=1.15):
    """our light for what a film's print of it shows: `pressed` the other way"""
    v = cp.minimum(cp.exp(l), 0.997)
    v = cp.where(v > 0.5, 0.5 * (1 - cp.log(cp.maximum(2 * (1 - v), 1e-6))), v)
    return (cp.log(cp.maximum(v, 1e-4) / 0.18) / contrast + math.log(0.18 / exposed)).astype('f')


def bandof(a, m, lo, hi):
    return near(a * m, lo) / cp.maximum(near(m, lo), 0.05) - near(a * m, hi) / cp.maximum(near(m, hi), 0.05)


def pressed(l, contrast=1.45, exposed=1.15):
    """our light as a film prints it, in logarithms: what the photograph's contrast is held against"""
    v = 0.18 * cp.exp(contrast * (l + math.log(exposed / 0.18)))
    return cp.log(cp.where(v > 0.5, 1 - 0.5 * cp.exp(1 - 2 * cp.minimum(v, 20)), v)).astype('f')


def within(want, top, w, km):
    """the light wanted, no brighter over km than top, the light of a full sheet: past that no thickness helps, and what is finer keeps its shape"""
    m = cp.maximum(near(w, km), 1e-3)
    return want - cp.maximum(near((want - top) * w, km) / m, 0)


def onward(a, w):
    k = 8
    n = (a.shape[0] // k, a.shape[1] // k)
    p = lambda v: v[: n[0] * k, : n[1] * k].reshape(n[0], k, n[1], k).mean((1, 3))
    A, Wt = p(a * (w > 0)), p((w > 0).astype('f'))
    num, den = cp.zeros(n, 'f'), cp.zeros(n, 'f')
    out = A / cp.maximum(Wt, 1e-3)
    has = cp.clip(Wt * 1.5, 0, 1)
    for km in (12.0, 30.0, 70.0):
        g = lambda v: gf(v, (km / KY / k, km / KX / k))
        m = g(Wt)
        v = g(A) / cp.maximum(m, 1e-4)
        take = cp.clip(m * 8, 0, 1)
        num = num + (1 - den) * take * v
        den = den + (1 - den) * take
    fade = cp.clip(gf(Wt, (70 / KY / k, 70 / KX / k)) * 3, 0, 1)
    out = out * has + (1 - has) * num / cp.maximum(den, 1e-3) * fade
    return back(out, a.shape)


def back(v, shape):
    y = cp.clip((cp.arange(shape[0], dtype='f') + 0.5) / 8 - 0.5, 0, v.shape[0] - 1)
    x = cp.clip((cp.arange(shape[1], dtype='f') + 0.5) / 8 - 0.5, 0, v.shape[1] - 1)
    return mc(v, cp.stack(cp.meshgrid(y, x, indexing='ij')), order=1).astype('f')


BANDS = ((0.35, 0.8), (0.8, 1.6), (1.6, 3.2), (3.2, 6.4), (6.4, 12.8))
if __name__ == '__main__':
    t0 = time.time()
    step = float(sys.argv[2]) if len(sys.argv) > 2 else 0.7
    s = load()
    ab = np.load('/tmp/pacific/maps/about.npz')
    V = cp.asarray(ab['V'])
    heap = cp.asarray(ab['heap'])
    F = cp.asarray(ab['F'])
    known, core = cp.asarray(ab['known']), cp.asarray(ab['core'])
    Vs = near(V, 3.0)
    O = ours(sys.argv[1])
    k = O.shape[1] / 5568
    P = photograph(0.5 / k * 0.8)
    O = cp.stack([gf(O[..., c], 0.35) for c in range(3)], -1)
    es, ns, up = toward()
    S = s['tU'] / cp.maximum(s['tU'] + s['tL'], 1e-3)
    new = dict(s)
    for who, h, d, t, m in (
        ('U', s['aU'] + s['dU'], s['dU'], s['tU'], ((S > 0.6) | (F > 0.08))),
        ('L', s['aL'] + s['dL'], s['dL'], s['tL'], (S < 0.12) | (V > 0.45) | (heap < 0.35)),
    ):
        a, ok1 = laid(O, h, False)
        b, ok2 = laid(P, h, True)
        w = (m & ok1 & ok2 & (known > 0.9)).astype('f')
        w = near(w, 0.6) > 0.97
        w = w.astype('f')
        oa = cp.log(cp.maximum(a @ LUM, 1e-4))
        lb = cp.log(cp.maximum(b @ LUM, 1e-4))
        la = pressed(oa)
        lt = cp.log(cp.maximum(t, 0.05))
        rm = cp.sqrt(near(bandof(lb, w, 0.35, 4.0) ** 2 * w, 8.0) / cp.maximum(near(w, 8.0), 0.05))
        parts = (
            dict(mass=w * (heap > 0.3), veil=w * (heap <= 0.3) * (F > 0.9) * (V < 0.3), edge=w * (heap <= 0.3) * ((F <= 0.9) | (V >= 0.3)) * (1 - Vs))
            if who == 'U'
            else dict(sheet=w * (rm <= 0.05) * (F < 0.1), heaps=w * (rm > 0.05) * (F < 0.1), under=w * (F >= 0.1) * cp.clip(1 - 2 * heap, 0, 1))
        )
        dH = cp.zeros_like(h)
        dT = cp.zeros_like(h)
        firm = cp.clip((rm - 0.045) / 0.06, 0, 1) if who == 'U' else cp.ones_like(rm)
        parts = {k_: near(v_, 1.0) for k_, v_ in parts.items()}
        for name, q in parts.items():
            i = q > 0.5
            if int(i.sum()) < 20000:
                continue
            r = cp.median(a[i], 0) / cp.median(b[i], 0)
            print(f"{who} {name}: {int(i.sum())} places, ours over the photograph's R G B", cp.asnumpy(r).round(2))
            for lo_, hi_ in BANDS:
                A, B, D, L = [bandof(v, w, lo_, hi_) for v in (la, lb, d, lt)]
                gy, gx = cp.gradient(D)
                G = -(gx / KX * es - gy / KY * ns)
                X = cp.stack([D[i], G[i], L[i]], 1)
                X = X - X.mean(0)
                y = A[i] - A[i].mean()
                c = cp.linalg.solve(X.T @ X + cp.diag(1e-3 * (X * X).sum(0) + 1e-9), X.T @ y)
                fit = X @ c
                r2 = float((fit * y).sum() / cp.maximum((y * y).sum(), 1e-9))
                sd = lambda v: float(v[i].std())
                cor = float(cp.corrcoef(A[i], B[i])[0, 1])
                print(
                    f'   {lo_}-{hi_} km: light photo {sd(B)*100:.1f} % ours {sd(A)*100:.1f} %, alike {cor:.2f}; height {sd(D)*1000:.0f} m; by height {float(c[0]):.2f}/km, by slope {float(c[1]):.2f}, by thickness {float(c[2]):.2f} (tells {r2:.2f})'
                )
                if step > 0:
                    # what more height and thickness it takes, by its own answer, held to what stands
                    sure = 1.0 if name == 'mass' else min(1.0, max(0.0, cor) ** 1.5 * 1.15)
                    E = ((1.15 if name == 'mass' else 1) * B - A) * q * sure * (firm if name == 'mass' else 1)
                    ah, at_ = float(c[0]), float(c[2])
                    ky = 2 * np.pi * cp.fft.fftfreq(ny, KY)[:, None]
                    kx = 2 * np.pi * cp.fft.rfftfreq(nx, KX)[None]
                    se, sn = float(es[i].mean()), float(ns[i].mean())
                    ks = kx * se - ky * sn
                    Tr = ah - 1j * ks * float(c[1])
                    e = cp.fft.rfft2(E)
                    lam = ((0.2 if name == 'mass' else 0.35) * sd(A) / max(sd(D), 0.02)) ** 2 + 0.02
                    dH += (
                        cp.fft.irfft2(cp.conj(Tr) * e / (abs(Tr) ** 2 + lam), s=(ny, nx)).astype('f') * (name in ('mass', 'sheet', 'heaps', 'under'))
                        - (max(0.0, 1 - sd(B) / max(sd(A), 1e-6)) + 0.5 * (1 - sure)) * D * q * (name in ('sheet', 'heaps', 'mass', 'under'))
                        - (0.35 * (1 - firm) * D * q if name == 'mass' else 0)
                    )
                    at_ = max(at_, 0.15)
                    dT += E * at_ / (at_**2 + 0.06) * (name != 'sheet') * (1 - 0.5 * heap if name == 'mass' else heap if who == 'U' else 1)
        # how bright it is over tens of kilometres, as the camera would print it: thicker where too dark
        f = [
            cp.log(cp.maximum(laid(ours(f'/tmp/pacific/raw/{"high" if who == "U" and i else "sheet"}{i}.png'), h, False)[0] @ LUM, 1e-4))
            for i in range(8)
        ]
        wants = within(unprinted(lb), f[3], w, 6.0) - oa
        broad = near(wants * w, 9.0) / cp.maximum(near(w, 9.0), 0.05) * cp.clip(near(w, 9.0) * 3, 0, 1)
        for name, q in parts.items():
            if int((q > 0.5).sum()) > 20000:
                print(
                    f'   {who} {name}: the light wanted over ours',
                    round(float(cp.exp(cp.median(broad[q > 0.5]))), 2),
                    'thickness',
                    cp.percentile(t[q > 0.5], cp.asarray([10, 50, 90])).round(1),
                )
        if step > 0:
            # the broad part by the answer of the sheets of known thickness: a step of Newton's, and on behind the station's panel as it was beside it
            veiled = near(cp.clip((0.4 - Vs) / 0.25, 0, 1) * cp.clip((F - 0.7) / 0.25, 0, 1), 4.0)
            wide = 0
            if who == 'L':
                ans = cp.maximum(near(slope(scale(t), f, TS), 2.0), 0.10)
                wide = cp.clip(onward(cp.clip(broad, -0.6, 0.6), w) / ans * 0.8, -1.0, 1.0) * (1 - 0.3 * veiled) * cp.clip(t / 1.0, 0, 1)
            soft = near(w, 0.8) * cp.clip((up - 0.015) / 0.035, 0.1, 1)
            new['d' + who] = cp.clip(d + step * cp.clip(dH, -0.5, 0.5) * soft, -1.2, 1.4)
            new['t' + who] = cp.clip(t * cp.exp(step * (cp.clip(dT, -1.2, 1.2) * soft + wide)), 0, 14 if who == 'L' else cp.maximum(t, 24.0))
            if who == 'U':
                # a veil is as thick as the level sheet that shines so there: a step of Newton's at each place by the sheets' own light, but for what shines through from under it
                now = scale(t)
                more = (under(wants + oa, w) - under(oa, w)) * ease(near(w, 2.0) * 2) / cp.maximum(near(slope(now, f, HIGH), 1.0), 0.12)
                own = ease((0.5 - heap) / 0.4) * ease(F / 0.3)
                new['tU'] = cp.maximum(cp.exp(scale(new['tU']) + cp.clip(0.6 * more, -0.8, 0.8) * own * soft) - 0.05, 0)
                new['tU'] = cp.minimum(new['tU'], 3 + 40 * near(ease((heap - 0.2) / 0.6), 4.0))
            if who == 'L':
                # round the sun's glint a shadow is no gap: the sea in it would shine brighter than the cloud, and the photograph is dark there
                new['tL'] = cp.maximum(new['tL'], 0.45 * near(new['tL'], 2.5) * cp.clip((36 - tilted()) / 8, 0, 1))
            new['tU'] = cp.maximum(new['tU'], 3.0 * ease((core - 0.5) / 0.5))
            # the relief stands about the layer's even top: what is wider is not the light's to tell, and a rim round the heaps no cloud has
            new['dU'] = (new['dU'] - near(new['dU'] * heap, 12.0) / cp.maximum(near(heap, 12.0), 0.1)) * ease((heap - 0.1) / 0.7)
            q_ = cp.maximum(-new['dU'] - 0.35, 0)
            new['dU'] = cp.where(new['dU'] < -0.35, -0.35 - 0.45 * (1 - cp.exp(-q_ / 0.45)), new['dU'])
    if step > 0:
        save(s, '/tmp/pacific/maps/before.npz')
        save(new)
        write(new)
    print(round(time.time() - t0, 1), 's')
