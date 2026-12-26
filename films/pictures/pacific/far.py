"""far.py [<raw frame>]: the clouds near the Earth's edge, where one pixel holds kilometres along the ray and no two photographs part the layers, by 2941's own light.
They are one high sheet there, everywhere as thick as makes a level one shine as the photograph does: seen so aslant, a thin one alone has its brightness and its colour.
Before the edge it gives way to a low one: only that is as dim as the photograph's last clouds, and a high one that went on would stand over the edge as a second edge.
With a frame of ours they are set right by what differs. It writes them into beyond.npz, and the maps anew"""

from state import *
from refine import laid, ours, photograph, unprinted, within, LUM
from sheets import HIGH, TS, scale, thick, slope

WEST = 2816  # the first column it looks at
STATION = R + CAM[2941]['h']
# the sheets' heights, km, their own that tell the thickness, their names, and the thickness past which more of it does not show
KINDS = dict(U=(9.0, 'high', HIGH, 3.0), L=(1.4, 'sheet', TS, 8.0))


def places():
    la = (BOX[3] - (cp.arange(TALL, dtype='f') + 0.5) * NORTH) * r_
    lo = (BOX[0] + (cp.arange(WEST, WIDE, dtype='f') + 0.5) * EAST) * r_
    return cp.stack(
        [cp.cos(la)[:, None] * cp.cos(lo)[None], cp.cos(la)[:, None] * cp.sin(lo)[None], cp.broadcast_to(cp.sin(la)[:, None], (len(la), len(lo)))], -1
    ).astype('f')


def shine(img, U, h, photo):
    """the logarithm of a picture's light on the places, and which it sees"""
    out, ok = cp.zeros(h.shape, 'f'), cp.zeros(h.shape, bool)
    for j in range(0, TALL, 1024):
        rows = slice(j, j + 1024)
        a, ok[rows] = laid(img, h[rows], photo, U[rows], 0.012)
        out[rows] = cp.log(cp.maximum(a @ LUM, 1e-4))
    return cp.nan_to_num(out), ok


def nearer(U, ug, most):
    """the places, those over `most` degrees away drawn in to it along their own way out"""
    m = cp.asarray(CAM[2941]['c'] / STATION, 'f')
    v = U - (U @ m)[..., None] * m
    v /= cp.maximum(cp.linalg.norm(v, axis=-1, keepdims=True), 1e-6)
    a = (cp.minimum(ug, most) * r_)[..., None]
    return (cp.cos(a) * m + cp.sin(a) * v).astype('f')


def rises(U, h):
    """the sine of the sight's height over the level, at the places"""
    up = CAM[2941]['c'] / STATION
    c = cp.clip(U @ cp.asarray(up, 'f'), -1, 1)
    r = R + h
    return ((STATION * c - r) / cp.sqrt(STATION**2 + r * r - 2 * STATION * r * c)).astype('f')


if __name__ == '__main__':
    t0 = time.time()
    path = '/tmp/pacific/maps/beyond.npz'
    o = {k: cp.asarray(v.astype('f')) for k, v in np.load(path).items()}
    s = load()
    w = onfull(s['seen'])
    col = (slice(None), slice(WEST, WIDE))
    U = places()
    ug = cp.degrees(cp.arccos(cp.clip(U @ cp.asarray(CAM[2941]['c'] / STATION, 'f'), -1, 1)))
    turn = len(sys.argv) > 1
    photo = photograph(1.2 if turn else 0.7)
    frame = ours(sys.argv[1]) if turn else None
    mine = ease((ug - 8.5) / 2.5)
    # the high one ends where a sight over its top still meets the ground
    whose = dict(U=1 - ease((ug - 12.3) / 4.4), L=ease((ug - 11.8) / 4.4))
    far = o['far'][col]
    for k, (height, name, ts, most) in KINDS.items():
        a, t_ = 'a' + k, 't' + k
        h = near((onfull(s[a]) * w + o[a] * (1 - w))[col], 7.0) if turn else cp.full_like(ug, height)
        rise = rises(U, h)
        want, ok = shine(photo, U, h, True)
        sure = ok * cp.clip((rise - 0.015) / 0.03, 0, 1)
        f = []
        for i in range(len(ts)):
            v = ours(f'/tmp/pacific/raw/{name if i else "sheet"}{i}.png')
            v = shine(cp.stack([gf(v[..., c], 0.8) for c in range(3)], -1), U, h, False)[0]
            f.append(v if i == 0 else cp.maximum(v, f[-1] + 0.004))
        want = within(unprinted(want), f[3], sure, 12.0)
        i = (sure > 0.5) & (mine > 0.5) & (whose[k] > 0.5)
        if turn:
            got, ok2 = shine(frame, U, h, False)
            differs = (want - got) * (ok & ok2)
            now = scale(o[t_][col] / cp.maximum(whose[k], 0.05))
            t = now + cp.clip(0.7 * differs / cp.maximum(slope(now, f, ts), 0.12), -0.7, 0.7) * sure * (1 - w[col]) * whose[k]
            print(f'far {k}: the photograph over ours, 10 50 90 %', cp.exp(cp.percentile(differs[i], cp.asarray([10, 50, 90]))).round(2))
        else:
            t = thick(want, f, ts)[0]
            if k == 'U':
                # what stands behind the edge goes with what stands before it the same way out
                far = near(shine(photo, nearer(U, ug, 18.0), h, True)[1].astype('f'), 6.0) * mine
                o['far'][col] = far
                for q in ('dU', 'dL'):
                    o[q] = o[q] * (1 - o['far'])
            o[a][col] = height * far + o[a][col] * (1 - far)
            print(
                f'far {k}: {int(i.sum())} places; the photograph',
                cp.exp(cp.percentile(want[i], cp.asarray([5, 50, 95]))).round(3),
                'sheets of',
                ts,
                [round(float(cp.exp(cp.median(v[i]))), 3) for v in f],
            )
        t = cp.clip(cp.exp(filled(t, sure)) - 0.05, 0, most)
        print('   thickness', cp.percentile(t[i], cp.asarray([5, 25, 50, 75, 95])).round(2))
        # after the first, which laid it over GOES's, a turn's is all that stands there
        share = ease(far / 0.3) if turn else far
        o[t_][col] = t * whose[k] * share + o[t_][col] * (1 - share)
        del f, want, sure
    np.savez(path, **{k: cp.asnumpy(v).astype(np.float16) for k, v in o.items()})
    write(s)
    print(round(time.time() - t0, 1), 's')
