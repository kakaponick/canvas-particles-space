"""The cameras of the series by its horizon, its orbit and matched points together. -> /tmp/pacific/series/cams.json"""

import sys, json, numpy as np, time
from series import *
from scipy.ndimage import gaussian_filter1d, median_filter

t0 = time.time()
OUT = [a for a in sys.argv if a.endswith('.json')][0]
HOLD = 2938 if '--all' not in sys.argv else None
N = [n for n in T]
ti = np.array([T[n] for n in N])


# --- the horizon: the blue's rise from the sky to the limb's own light
def limb(n):
    # where the blue, for one exposure, crosses a level of the high air's own, over any cloud
    a = lin(n)
    xs = np.arange(1900, 5500, 40)
    out = []
    for x in xs:
        if x > 4000 and n < 2937:
            continue
        c = np.asarray(a[1200:2600, x - 8 : x + 9, 2]).mean(1)
        c = gaussian_filter1d(c, 1.5)
        sky = np.median(c[:150])
        d = (c - sky) / E[n] / LEVEL
        d = d * (np.arange(len(d)) > 150)
        k = np.argmax(d > 2.5)
        if k < 20:
            continue
        j = k - np.argmax(d[k::-1] < 1) + 1
        out.append((x, 1200 + j - 1 + (1 - d[j - 1]) / max(d[j] - d[j - 1], 1e-9)))
    return np.array(out)


LEVEL = float(([a[2:] for a in sys.argv if a.startswith('l=')] or ['12'])[0])
opt = lambda k, d: float(([a[len(k) + 1 :] for a in sys.argv if a.startswith(k + '=')] or [d])[0])
L = {n: limb(n) for n in N}
for n in N:
    x, y = L[n].T
    p = np.polyfit(x, y, 4)
    r = y - np.polyval(p, x)
    ok = abs(r) < 8
    p = np.polyfit(x[ok], y[ok], 4)
    r = y - np.polyval(p, x)
    ok = abs(r) < 4
    L[n] = L[n][ok]
# --- tracks
z = np.load('/tmp/pacific/series/matches.npz')
m = z['m']
P = {n: z[f'p{n}'] for n in N}
top_ = lambda n, p: np.interp(p[:, 0], *L[n].T) + 25
good = {n: (P[n][:, 0] > 1800) & (P[n][:, 1] > top_(n, P[n])) for n in N}
off = {n: i * 100000 for i, n in enumerate(N)}
parent = {}


def find(a):
    while parent.setdefault(a, a) != a:
        parent[a] = parent[parent[a]]
        a = parent[a]
    return a


for a, i, b, j in m:
    if good[a][i] and good[b][j]:
        parent[find(off[a] + i)] = find(off[b] + j)
tr = {}
for a in list(parent):
    tr.setdefault(find(a), []).append(a)
obs = []
k = 0
rng = np.random.default_rng(1)
keys = [q for q in tr.values() if len(q) >= 2 and len({a // 100000 for a in q}) == len(q)]
print('tracks', len(keys), 'by length', np.bincount([len(q) for q in keys]))
span = lambda q: abs(ti[max(a // 100000 for a in q)] - ti[min(a // 100000 for a in q)])
keys.sort(key=lambda q: -len(q) - span(q) / 40)
keys = keys[: ([int(a[2:]) for a in sys.argv if a.startswith('n=')] or [9000])[0]]
for q in keys:
    for a in q:
        obs.append((a // 100000, k, *P[N[a // 100000]][a % 100000]))
    k += 1
obs = np.array(obs)
F = obs[:, 0].astype(int)
K = obs[:, 1].astype(int)
uv = obs[:, 2:]
np_ = k
# --- unknowns: g = az, h0, hdot, f, k1, k2, limb height, wind e, n at the ground, their change a km; att = down, head, turn a frame
LAT, LON = 47.7, -167.2
g = np.array([112.8, 430.0, 0.0, 2660.0, 0.0, 0.0, 22.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0])
gs = np.array([0.5, 5.0, 0.02, 60.0, 0.06, 0.06, 10.0, 0.010, 0.010, 0.0005, 0.0005, 8.0, 8.0, 20.0, 20.0, 0.05])
g0 = g.copy()
gs[7:9] = opt('w', 0.002)
gs[1] = opt('h', 5)
for s in sys.argv:
    if s.startswith('az='):
        g[0] = g0[0] = float(s[3:])
la, lo = orbit(LAT, LON, g[0], ti)
HD = 68.0
for s in sys.argv:
    if s.startswith('hd='):
        HD = float(s[3:])
att = np.tile([22.2, HD, 1.2, 0.0], (len(N), 1))
REF = N.index(2940)
Lx = np.concatenate([np.c_[np.full(len(L[n]), i), L[n]] for i, n in enumerate(N)])
LF = Lx[:, 0].astype(int)


def cam(g, att):
    la, lo = orbit(LAT, LON, g[0], ti + att[:, 3])
    return la, lo, g[1] + g[2] * (ti + att[:, 3]), att[:, 0], att[:, 1], att[:, 2]


G = np.load('/tmp/pacific/goes/grid.npz')
from scipy.ndimage import gaussian_filter as gf

_h = G['height']
_k = np.isfinite(_h).astype(float)
_h = gf(np.nan_to_num(_h), 3) / np.maximum(gf(_k, 3), 1e-3)


def goesh(la, lo):
    i = np.clip(((G['lat'][0] - la) / 0.02).round().astype(int), 0, _h.shape[0] - 1)
    j = np.clip(((lo - G['lon'][0]) / 0.02).round().astype(int), 0, _h.shape[1] - 1)
    ok = (la < 59.9) & (la > 40.1) & (lo > -171.9) & (lo < -140.1)
    return np.where(ok, _h[i, j], 5.0), np.where(ok, 1.0, 3.0)


# the wind by height, GOES's tracked clouds, km/s to the east and north
WZ = [0, 3, 6, 8, 10, 14]
WE = np.array([-4, -4.5, 9, 20.5, 24.5, 25]) / 1e3
WN = np.array([-6, -5.5, 2.5, 3.8, 3.4, 3]) / 1e3
wind = lambda h: (np.interp(h, WZ, WE), np.interp(h, WZ, WN))


def res(g, att, X):
    """X: lat, lon of the place at 2941's moment, height"""
    la, lo, h, d, hd, tu = cam(g, att)
    e, n, u = axes(X[K, 0], X[K, 1])
    hh = X[K, 2]
    tt = (ti + att[:, 3])[F]
    we, wn = wind(hh)
    w = (we + g[7]) * tt, (wn + g[8]) * tt
    p = u + (e * w[0][:, None] + n * w[1][:, None]) / R
    p /= np.linalg.norm(p, axis=-1, keepdims=True)
    p = p * (R + hh)[:, None]
    x, y, _ = project(p, la[F], lo[F], h[F], d[F], hd[F], tu[F], g[3], g[4], g[5], g[13], g[14], g[15])
    return np.stack([x - uv[:, 0], y - uv[:, 1]], -1)


def limbres(g, att):
    la, lo, h, d, hd, tu = cam(g, att)
    ri, to, ah, u = camera(la, lo, d, hd, tu)
    out = np.zeros(len(Lx))
    # the ray's lowest height over the ground against the limb's, turned to pixels
    x = (Lx[:, 1] - W / 2 - g[13]) / g[3]
    y = (H / 2 + g[14] - Lx[:, 2]) / g[3]
    xu, yu = x.copy(), y.copy()
    for _ in range(6):
        q = xu * xu + yu * yu
        s = 1 + g[4] * q + g[5] * q * q + g[15] * q**3
        xu, yu = x / s, y / s
    v = ah[LF] + ri[LF] * xu[:, None] + to[LF] * yu[:, None]
    v /= np.linalg.norm(v, axis=-1, keepdims=True)
    c = u[LF] * (R + h[LF])[:, None]
    b = (c * v).sum(-1)
    low = np.linalg.norm(c - v * b[:, None], axis=-1) - R
    side = x * 1.0
    return (low - g[6] - g[11] * side - g[12] * side**2) / (-b) * g[3] * np.sqrt(1 + xu * xu + yu * yu)


def ground(g, att, hh=4.0):
    la, lo, h, d, hd, tu = cam(g, att)
    ri, to, ah, u = camera(la, lo, d, hd, tu)
    X = np.zeros((np_, 3))
    best = np.full(np_, -1e9)
    x = (uv[:, 0] - W / 2) / g[3]
    y = (H / 2 - uv[:, 1]) / g[3]
    v = ah[F] + ri[F] * x[:, None] + to[F] * y[:, None]
    v /= np.linalg.norm(v, axis=-1, keepdims=True)
    c = u[F] * (R + h[F])[:, None]
    b = (c * v).sum(-1)
    D = b * b - (c * c).sum(-1) + (R + hh) ** 2
    s = -b - np.sqrt(np.maximum(D, 0))
    p = c + v * s[:, None]
    p /= np.linalg.norm(p, axis=-1, keepdims=True)
    order = np.argsort(ti[F])  # the latest, nearest look wins
    X[K[order], 0] = np.arcsin(p[order, 2]) / r_
    X[K[order], 1] = np.arctan2(p[order, 1], p[order, 0]) / r_
    X[:, 2] = hh
    return X


LW = opt('lw', 1.0)


def solve(g, att, X, free, ptfree, steps, sc, hs, held=()):
    lam = 1e-3
    last = None
    nf = len(N)
    ng = len(g)

    def cost(g, att, X):
        r = res(g, att, X)
        q = (r * r).sum(-1) / sc**2
        l = limbres(g, att) / 3.0
        return (
            (np.log1p(q)[~np.isin(F, held)]).sum()
            + (LW * np.log1p((l / 2) ** 2) * 4).sum()
            + (((g - g0) / gs) ** 2).sum()
            + ((att[:, 3] / 0.5) ** 2).sum()
            + (np.log1p(((X[:, 2] - HP[0]) / HP[1] / 1.5) ** 2) * 2).sum()
        )

    for it in range(steps):
        r = res(g, att, X)
        q = (r * r).sum(-1) / sc**2
        w = 1 / (1 + q) / sc**2
        w[np.isin(F, held)] = 0
        n_ = ng + 4 * nf
        Jc = np.zeros((len(r), 2, ng + 4))
        for a in range(ng):
            if not free[a]:
                continue
            e = np.zeros(ng)
            e[a] = gs[a] * 1e-3
            Jc[:, :, a] = (res(g + e, att, X) - r) / e[a]
        for a in range(4 if ptfree else 3):
            e = np.zeros(4)
            e[a] = 1e-4
            Jc[:, :, ng + a] = (res(g, att + e, X) - r) / 1e-4
        Jp = np.zeros((len(r), 2, 3))
        for a in range(3):
            if a == 2 and not ptfree:
                continue
            s = [1e-5, 1e-5, 1e-3][a]
            e = np.zeros(3)
            e[a] = s
            Jp[:, :, a] = (res(g, att, X + e) - r) / s
        # limb
        l = limbres(g, att) / 3.0
        lw = LW / (1 + (l / 2) ** 2)
        Jl = np.zeros((len(l), ng + 4))
        for a in range(ng):
            if free[a]:
                e = np.zeros(ng)
                e[a] = gs[a] * 1e-3
                Jl[:, a] = (limbres(g + e, att) / 3 - l) / e[a]
        for a in range(4 if ptfree else 3):
            e = np.zeros(4)
            e[a] = 1e-4
            Jl[:, ng + a] = (limbres(g, att + e) / 3 - l) / 1e-4
        A = np.zeros((n_, n_))
        bb = np.zeros(n_)
        for i in range(nf):
            ix = np.r_[np.arange(ng), ng + 4 * i + np.arange(4)]
            s = F == i
            J = Jc[s]
            A[np.ix_(ix, ix)] += np.einsum('oca,ocb,o->ab', J, J, w[s])
            bb[ix] += np.einsum('oca,oc,o->a', J, r[s], w[s])
            s = LF == i
            J = Jl[s]
            A[np.ix_(ix, ix)] += (J * lw[s, None]).T @ J
            bb[ix] += (J * lw[s, None]).T @ l[s]
        A[np.arange(ng), np.arange(ng)] += 1 / gs**2
        bb[:ng] += (g - g0) / gs**2
        for i in range(nf):
            sd = 1e-6 if i == REF or not ptfree else 0.5
            A[ng + 4 * i + 3, ng + 4 * i + 3] += 1 / sd**2
            bb[ng + 4 * i + 3] += att[i, 3] / sd**2
        C = np.zeros((np_, 3, 3))
        cb = np.zeros((np_, 3))
        np.add.at(C, K, np.einsum('oca,ocb,o->oab', Jp, Jp, w))
        np.add.at(cb, K, np.einsum('oca,oc,o->oa', Jp, r, w))
        _q = (X[:, 2] - HP[0]) / HP[1]
        _w = 1 / (1 + (_q / 1.5) ** 2) / HP[1] ** 2
        C[:, 2, 2] += _w
        cb[:, 2] += (X[:, 2] - HP[0]) * _w
        if not ptfree:
            C[:, 2, 2] += 1e9
        C[:, [0, 1], [0, 1]] += 1e-6
        # points by cameras
        B = np.zeros((np_, 3, n_))
        for i in range(nf):
            ix = np.r_[np.arange(ng), ng + 4 * i + np.arange(4)]
            s = F == i
            t_ = np.einsum('oca,ocb,o->oab', Jp[s], Jc[s], w[s])
            for c_, col in enumerate(ix):
                np.add.at(B[:, :, col], K[s], t_[:, :, c_])
        c0 = cost(g, att, X) if last is None else last
        for tryy in range(6):
            Cd = C.copy()
            Cd[:, [0, 1, 2], [0, 1, 2]] *= 1 + lam
            Ci = np.linalg.inv(Cd)
            Y = np.einsum('pab,pbc->pac', Ci, B)
            S = A.copy()
            S[np.arange(n_), np.arange(n_)] *= 1 + lam
            S -= np.einsum('pab,pac->bc', B, Y)
            rhs = bb - np.einsum('pab,pa->b', Y, cb)
            S[np.arange(n_), np.arange(n_)] += 1e-9
            dx = -np.linalg.solve(S, rhs)
            dp = -np.einsum('pab,pb->pa', Ci, cb + np.einsum('pab,b->pa', B, dx))
            g2, a2, X2 = g + dx[:ng] * free, att + dx[ng:].reshape(nf, 4), X + dp
            c1 = cost(g2, a2, X2)
            if c1 < c0:
                lam = max(lam / 5, 1e-7)
                g, att, X = g2, a2, X2
                break
            lam *= 8
        done = c0 - c1 < 1e-4 * c0
        last = min(c0, c1)
        if done and it > 3:
            break
    r = res(g, att, X)
    e = np.hypot(*r.T)
    print(
        '  steps',
        it + 1,
        'cost',
        round(last),
        'miss px, median',
        np.median(e).round(2),
        '80%',
        np.percentile(e, 80).round(2),
        'limb',
        np.abs(limbres(g, att)).mean().round(2),
        'g',
        g.round(4),
    )
    return g, att, X


fr = lambda *on: np.array([1.0 if i in on else 0.0 for i in range(16)])
# first the horizon and still points
HP = np.full((2, np_), 5.0)
X = ground(g, att)
held = [] if HOLD is None else [N.index(HOLD)]
for k in range(3):
    g, att, X = solve(g, att, X, fr(6), False, 8, [60, 25, 10][k], 3.0)
    HP = np.stack(goesh(X[:, 0], X[:, 1]))
    X = ground(g, att)
X[:, 2] = HP[0]
g, att, X = solve(g, att, X, fr(1, 3, 6, 11), True, 10, 6, 3.0)
g, att, X = solve(g, att, X, fr(1, 2, 3, 4, 6), True, 15, 3, 3.0)
HP = np.stack(goesh(X[:, 0], X[:, 1]))
g, att, X = solve(g, att, X, fr(*range(16)), True, 30, 1.5, 3.0)
if held:
    g, att, X = solve(g, att, X, fr(*range(16)), True, 20, 1.0, 3.0, held)
r = res(g, att, X)
e = np.hypot(*r.T)
if held:
    # 2938 by the others' points: its own attitude alone
    i = held[0]
    s = F == i
    for _ in range(12):
        rr = res(g, att, X)[s]
        ww = 1 / (1 + (rr * rr).sum(-1))
        J = np.stack([(res(g, att + np.eye(4)[a] * 1e-4 * (np.arange(len(N)) == i)[:, None], X)[s] - rr) / 1e-4 for a in range(4)], -1)
        att[i] -= np.linalg.solve(np.einsum('oca,ocb,o->ab', J, J, ww), np.einsum('oca,oc,o->a', J, rr, ww))
    r = res(g, att, X)
    e = np.hypot(*r.T)
la, lo, h, *_ = cam(g, att)
for i, n in enumerate(N):
    print(
        n,
        'dt',
        att[i, 3].round(3),
        'at',
        la[i].round(3),
        lo[i].round(3),
        h[i].round(2),
        'down head turn',
        att[i, :3].round(3),
        'points',
        (F == i).sum(),
        'miss median',
        np.median(e[F == i]).round(2),
        'limb',
        np.abs(limbres(g, att)[LF == i]).mean().round(2),
    )
ok = np.ones(np_, bool)
np.logical_and.at(ok, K, e < 3)
q = X[ok]
d = np.degrees(np.arccos(np.clip((axes(q[:, 0], q[:, 1])[2] * axes(np.array(LAT), np.array(LON))[2]).sum(-1), -1, 1))) * 111.2
q_ = X[ok]
hp_ = goesh(q_[:, 0], q_[:, 1])[0]
print('height over GOES, km:', np.percentile(q_[:, 2] - hp_, [5, 25, 50, 75, 95]).round(2))
print('points that hold', ok.sum(), 'heights by distance under 2941:')
for a in range(0, 2000, 200):
    s = (d >= a) & (d < a + 200)
    if s.sum() > 20:
        print(a, s.sum(), np.percentile(q[s, 2], [5, 25, 50, 75, 95]).round(2))
json.dump(
    dict(g=list(g), att={n: list(att[i]) for i, n in enumerate(N)}, at={n: [la[i], lo[i], h[i]] for i, n in enumerate(N)}), open(OUT, 'w'), indent=1
)
np.savez('/tmp/pacific/series/points.npz', X=X, ok=ok) if OUT.endswith('cams.json') else 0
print(round(time.time() - t0), 's')
