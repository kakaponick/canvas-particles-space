"""Matched points of the series: SIFT on local contrast, every pair within 60 s -> /tmp/pacific/series/matches.npz"""

import sys, numpy as np, cv2, time
from series import *
from concurrent.futures import ThreadPoolExecutor

cv2.setNumThreads(3)
S = 2


def even(n):
    g = np.asarray(lin(n))[..., 1]
    g = cv2.resize(g, (W // S, H // S), interpolation=cv2.INTER_AREA)
    m = cv2.GaussianBlur(g, (0, 0), 12)
    d = g - m
    s = np.sqrt(cv2.GaussianBlur(d * d, (0, 0), 24))
    q = d / (s + 0.02 * m + 2e-4)
    return np.clip(q * 40 + 128, 0, 255).astype(np.uint8), m


def one(n):
    im, m = even(n)
    k, d = cv2.SIFT_create(40000, 3, 0.02, 12).detectAndCompute(im, None)
    p = np.array([q.pt for q in k]) * S + (S - 1) / 2
    sz = np.array([q.size for q in k])
    d = np.sqrt(d / np.maximum(d.sum(1, keepdims=True), 1e-6)).astype(np.float32)
    return p, d, sz


t0 = time.time()
N = list(T)
with ThreadPoolExecutor(11) as pool:
    F = dict(zip(N, pool.map(one, N)))
print({n: len(F[n][0]) for n in N}, round(time.time() - t0))
import cupy as cp


def pair(a, b):
    A, B = cp.asarray(F[a][1]), cp.asarray(F[b][1])
    s = A @ B.T
    j = cp.argmax(s, 1)
    top = s[cp.arange(len(A)), j]
    s2 = s.copy()
    s2[cp.arange(len(A)), j] = -1
    se = s2.max(1)
    back = cp.argmax(s, 0)
    ok = (back[j] == cp.arange(len(A))) & ((2 - 2 * top) < 0.82**2 * (2 - 2 * se))
    i = cp.nonzero(ok)[0]
    return cp.asnumpy(i), cp.asnumpy(j[i])


out = []
for x, a in enumerate(N):
    for b in N[x + 1 :]:
        if T[b] - T[a] > 60:
            continue
        i, j = pair(a, b)
        p, q = F[a][0][i], F[b][0][j]
        # the station moves with the camera: matches that stand still are its own
        still = np.hypot(*(p - q).T) < 0
        if len(i) < 20:
            continue
        Fm, ok = cv2.findFundamentalMat(p, q, cv2.USAC_MAGSAC, 2.0, 0.9999, 20000)
        ok = ok.ravel() > 0
        out += [(a, int(u), b, int(v)) for u, v in zip(i[ok], j[ok])]
        print(a, b, len(i), ok.sum(), 'median move', np.median(p[ok] - q[ok], 0).round(1))
np.savez('/tmp/pacific/series/matches.npz', m=np.array(out), **{f'p{n}': F[n][0] for n in N})
print(round(time.time() - t0), 's')
