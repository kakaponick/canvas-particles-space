"""The series, its times and the lens: shared by every step"""

import numpy as np, os
from PIL import Image

R = 6371.0
H, W = 3712, 5568
r_ = np.pi / 180
T = {
    2932: 24.74,
    2933: 52.60,
    2934: 61.36,
    2935: 64.04,
    2936: 88.04,
    2937: 98.56,
    2938: 107.39,
    2939: 110.04,
    2940: 116.04,
    2941: 139.03,
    2942: 146.09,
}
T = {k: v - 139.03 for k, v in T.items()}
# exposure: seconds * iso / f^2
E = {
    2932: (0.001, 200, 22),
    2933: (0.001, 400, 22),
    2934: (0.00125, 400, 22),
    2935: (0.0015625, 400, 22),
    2936: (0.0015625, 400, 22),
    2937: (0.0015625, 400, 22),
    2938: (0.00125, 400, 22),
    2939: (0.002, 400, 22),
    2940: (0.002, 400, 20),
    2941: (0.002, 400, 20),
    2942: (0.002, 400, 22),
}
E = {k: a * b / c**2 for k, (a, b, c) in E.items()}


def lin(n):
    """The frame's light, sRGB undone, float32 h w 3"""
    p = f'/tmp/pacific/series/{n}.lin.npy'
    if os.path.exists(p):
        return np.load(p, mmap_mode='r')
    a = np.asarray(Image.open(f'/tmp/pacific/series/{n}.jpg').convert('RGB'))
    t = np.arange(256) / 255.0
    t = np.where(t <= 0.04045, t / 12.92, ((t + 0.055) / 1.055) ** 2.4).astype(np.float32)
    np.save(p, t[a])
    return t[a]


def axes(lat, lon):
    a, o = lat * r_, lon * r_
    z = np.zeros_like(o)
    return (
        np.stack([-np.sin(o), np.cos(o), z], -1),
        np.stack([-np.sin(a) * np.cos(o), -np.sin(a) * np.sin(o), np.cos(a)], -1),
        np.stack([np.cos(a) * np.cos(o), np.cos(a) * np.sin(o), np.sin(a)], -1),
    )


RATE, SPIN = 1.1267e-3, 7.2921e-5


def orbit(lat0, lon0, az, t):
    """The station's latitude and longitude t seconds past 2941, from where it went over the ground of a still Earth by az"""
    e, n, u = axes(np.asarray(lat0, float), np.asarray(lon0, float))
    d = e * np.sin(az * r_) + n * np.cos(az * r_)
    a = np.asarray(RATE * np.asarray(t, float))[..., None]
    p = u * np.cos(a) + d * np.sin(a)
    return np.arcsin(p[..., 2]) / r_, np.arctan2(p[..., 1], p[..., 0]) / r_ - SPIN * np.asarray(t) / r_


def camera(lat, lon, down, head, turn):
    """right, top, ahead and up, as globe_view.ts has them"""
    e, n, u = axes(np.asarray(lat, float), np.asarray(lon, float))
    c = lambda x: np.asarray(np.cos(np.asarray(x) * r_))[..., None]
    s = lambda x: np.asarray(np.sin(np.asarray(x) * r_))[..., None]
    over = lambda a, h: (n * c(a) + e * s(a)) * c(h) + u * s(h)
    ah, lv, hd = over(head, -np.asarray(down)), over(np.asarray(head) + 90, 0.0), over(head, 90 - np.asarray(down))
    t = -np.asarray(turn)
    return lv * c(t) + hd * s(t), hd * c(t) - lv * s(t), ah, u


def project(P, lat, lon, h, down, head, turn, f, k1, k2, cx=0.0, cy=0.0, k3=0.0):
    """Pixels of the full frame of places P, km from the middle"""
    ri, to, ah, u = camera(lat, lon, down, head, turn)
    v = P - u * np.asarray(R + h)[..., None]
    z = (v * ah).sum(-1)
    x = (v * ri).sum(-1) / z
    y = (v * to).sum(-1) / z
    q = x * x + y * y
    d = 1 + k1 * q + k2 * q * q + k3 * q**3
    return W / 2 + cx + f * x * d, H / 2 + cy - f * y * d, z
