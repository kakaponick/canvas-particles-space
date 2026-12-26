"""The frames' light on the measured heights, joined"""

from fuse import *

z = np.load('/tmp/pacific/series/fuse.npz')
Z = cp.asarray(z['z'])


def light(frames=(2942, 2941, 2940)):
    num = 0
    den = 0
    for n in frames:
        c = cp.asarray(z[f'c{n}'].astype('f'))
        w = cp.asarray(z[f'w{n}']) ** 2
        num = num + c * w[..., None]
        den = den + w
    return num / cp.maximum(den, 1e-12)[..., None], den > 0
