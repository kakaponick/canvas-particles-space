"""frames of 2941's pose with a level sheet of one thickness everywhere, 1.4 km up and 9 km up: what light of a place tells which thickness."""

import sys, re, numpy as np, cupy as cp
from PIL import Image

TS = (0.0, 0.4, 1.2, 3.0, 7.0, 15.0, 35.0, 90.0)
HIGH = (0.0, 0.1, 0.3, 0.8, 2.0, 5.0, 12.0, 30.0)
SHEETS = [(f'sheet{i}', t, 0) for i, t in enumerate(TS)] + [(f'high{i}', t, 255) for i, t in enumerate(HIGH) if t > 0]


def scale(t):
    """thickness as its light goes: a thin veil by what is added to it, a thick cloud by how many times it is thicker"""
    return cp.log(t + 0.05)


def thick(L, f, ts):
    """the thickness, by `scale`, of the level sheet that shines as L does, and how fast its light grows there; f the logarithms of the sheets' light at the places"""
    x = scale(cp.asarray(ts, 'f'))
    out, ans = cp.full_like(L, x[0]), cp.full_like(L, 0.05)
    for i in range(len(ts) - 1):
        a, b = f[i], cp.maximum(f[i + 1], f[i] + 0.004)
        on = L > a
        out = cp.where(on, x[i] + (x[i + 1] - x[i]) * cp.clip((L - a) / (b - a), 0, 1), out)
        ans = cp.where(on, (b - a) / (x[i + 1] - x[i]), ans)
    return out, ans


def slope(now, f, ts):
    """how fast the light grows with the thickness at the thickness now, by `scale`"""
    x = scale(cp.asarray(ts, 'f'))
    out = cp.full_like(now, 0.05)
    for i in range(len(ts) - 1):
        out = cp.where(now >= x[i], (f[i + 1] - f[i]) / (x[i + 1] - x[i]), out)
    return cp.maximum(out, 0.05)


if __name__ == '__main__':
    f = open('films/pictures/pacific/pose.js').read()
    for name, t, share in SHEETS:
        a = np.zeros((512, 512, 3), np.uint8)
        a[..., 0] = round(np.log1p(t) / np.log(151) * 255)
        a[..., 1] = share
        a[..., 2] = 127
        Image.fromarray(a).save(f'films/pictures/x_{name}_clouds.jpg', quality=100, subsampling=0)
        b = np.zeros((256, 256, 3), np.uint8)
        b[...] = (round(9 / 16 * 255), round(8 / 16 * 255), round(1.4 / 16 * 255))
        Image.fromarray(b).save(f'films/pictures/x_{name}_heights.jpg', quality=100, subsampling=0)
        s = (
            f.replace('pacific_clouds.jpg', f'x_{name}_clouds.jpg')
            .replace('pacific_heights.jpg', f'x_{name}_heights.jpg')
            .replace('fine: 2', 'fine: 2, detail: 0')
        )
        if t == 0:
            s = re.sub(r" clouds: \{.*?\},(?= night)", "", s, flags=re.S)
        open(f'/tmp/pacific/films/{name}.js', 'w').write(s)
