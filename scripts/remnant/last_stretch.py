#!/usr/bin/env python3
"""
A pair's last 100 M, measured against NRSur7dq4's own dynamics run forwards (Varma et al. 2019; gwsurrogate): the
numbers behind the scene's carry-back (src/lib/last_stretch.ts, kickPair in src/lib/companion.ts) and
docs/scene/waves.md, "The merger", and the pairs its laws are held to.

NRSur7dq4Remnant gives the kick from the pair's state 100 M before the peak. The scene has the state as the two
meet (the orbit's axis, the line they meet on, the spins) and carries it back over those 100 M by the model's
dynamics (stretch.py, `carry`, the scene's steps in numpy). Here a pair is laid 100 M before the peak, its last
100 M followed forwards by the model itself (the frame that follows the orbit's plane, the orbital phase, both
spins), and what the state it reaches gives is held against the kick the surrogate gives the state it started
from:

  the scene        the state as they meet carried back, from the moment the scene's grid gives (turn.json)
  its moment right the same from the moment read off this pair's own wave: what the grid's moment costs
  as they meet     the line turned back by the model's own turn, the spins and the axis taken as they meet: what
                   the carry-back is for
  the fit          Lousto, Zlochower, Dotti and Volonteri's (2012) on the line as they meet, the scene's kick
                   past the surrogate's reach

The moment they meet is the peak of |h_22| about the orbit's axis, read against the peak of the whole amplitude,
where the surrogate's clock starts, off the wave of the pair with the same spins along the orbit and none in its
plane, as the grid reads it (turn.py; 0.05 to 2 M before the whole peak).

    ~/e15/gws/bin/python -I scripts/remnant/last_stretch.py <NRSur7dq4.h5> <fit_7dq4.h5> [--pairs 300] [--seed 15]
                                                            [--checks 24] [--out rows.json]

--checks writes the first pairs of each kind, their state as they meet and the kick they owe, into
scripts/remnant/last_stretch.json, which the laws read (scripts/laws/pair.mjs). The environment is
scripts/remnant/env_dynamics.sh's. Some 0.5 s a pair.
"""
import argparse
import json
import math
import os
import sys
import warnings

import numpy as np

HERE = os.path.dirname(os.path.abspath(__file__))
# The folder's own module, which python -I leaves off the path
sys.path.insert(0, HERE)
import stretch  # noqa: E402

C_KM_S = 299792.458
BEFORE = stretch.BEFORE


def rotate (quat, vec):
    """vec turned by the unit quaternion [w, x, y, z]."""
    w, x, y, z = quat
    u = np.array([x, y, z])
    return vec + 2 * np.cross(u, np.cross(u, vec) + w * vec)


def about (vec, axis, angle):
    """Rodrigues' turn of vec about the unit axis."""
    return vec * math.cos(angle) + np.cross(axis, vec) * math.sin(angle) + axis * (axis @ vec) * (1 - math.cos(angle))


def fit_kick (q_heavy, heavy, light, axis, line):
    """Lousto, Zlochower, Dotti and Volonteri's kick (2012, eq. 12), in c: the scene's fit (kickPair)."""
    q = 1 / q_heavy
    eta = q / (1 + q) ** 2
    masses = 1.2e4 * eta ** 2 * (1 - q) / (1 + q) * (1 - 0.93 * eta)
    in_plane = 6.9e3 * eta ** 2 / (1 + q) * (heavy @ axis - q * (light @ axis))
    spun = 2 * (heavy @ axis + q * q * (light @ axis)) / (1 + q) ** 2
    differ = heavy - q * light
    on_line = (differ - (differ @ axis) * axis) @ line
    superkick = 16 * eta ** 2 / (1 + q) * (3677.76 + 2481.21 * spun + 1792.45 * spun ** 2 + 1506.52 * spun ** 3) * on_line
    across = np.cross(axis, line)
    xi = math.radians(145)
    return ((masses + in_plane * math.cos(xi)) * line + in_plane * math.sin(xi) * across + superkick * axis) / C_KM_S


def cubic_about (nodes, value):
    """The first of the four nodes about a value, held within them, and Lagrange's weights (remnant_fit.ts, cubicAbout)."""
    last = len(nodes) - 1
    held = min(max(value, nodes[0]), nodes[last])
    cell = 0
    while cell < last - 1 and nodes[cell + 1] <= held:
        cell += 1
    first = min(max(cell - 1, 0), last - 3)
    shares = []
    for node in range(4):
        share = 1.0
        for other in range(4):
            if other != node:
                share *= (held - nodes[first + other]) / (nodes[first + node] - nodes[first + other])
        shares.append(share)
    return first, shares


def main ():
    parser = argparse.ArgumentParser()
    parser.add_argument('nrsur')
    parser.add_argument('fit')
    parser.add_argument('--pairs', type=int, default=300)
    parser.add_argument('--seed', type=int, default=15)
    parser.add_argument('--out', default='')
    parser.add_argument('--checks', type=int, default=0)
    args = parser.parse_args()
    warnings.simplefilter('ignore')

    import gwsurrogate
    import surfinBH
    from surfinBH._dataPath import DataPath
    from scipy.interpolate import CubicSpline
    home = os.path.join(DataPath(), 'fit_7dq4.h5')
    if not os.path.exists(home):
        os.makedirs(DataPath(), exist_ok=True)
        os.symlink(os.path.abspath(args.fit), home)
    remnant = surfinBH.LoadFits('NRSur7dq4Remnant')
    sur = gwsurrogate.LoadSurrogate(args.nrsur)
    dim = sur._sur_dimless
    dynamics = stretch.read(args.nrsur)
    with open(os.path.join(HERE, 'turn.json')) as file:
        grid = json.load(file)['grid']
    ratios = [math.log(q) for q in grid['q']]
    mets = np.array(grid['met'])
    kick_of = lambda q, a, b: remnant.vf(q, a, b)[0]

    def met_of (q, heavy, light):
        """The M before the whole peak the two meet, as the scene reads the grid (meetsBefore)."""
        a, sa = cubic_about(ratios, math.log(q))
        b, sb = cubic_about(grid['chi1'], heavy)
        c, sc = cubic_about(grid['chi2'], light)
        return float(sum(sa[i] * sb[j] * sc[k] * mets[a + i, b + j, c + k] for i in range(4) for j in range(4) for k in range(4)))

    rng = np.random.default_rng(args.seed)

    def spin (most, along):
        size = rng.uniform(0, most)
        if along:
            return np.array([0, 0, size * rng.choice([-1, 1])])
        cos = rng.uniform(-1, 1)
        angle = rng.uniform(0, 2 * math.pi)
        sin = math.sqrt(1 - cos * cos)
        return size * np.array([sin * math.cos(angle), sin * math.sin(angle), cos])

    rows = []
    for index in range(args.pairs):
        # A third of the pairs with their spins along the orbit: nothing precesses, and the turn alone is held
        along = index % 3 == 0
        q = float(rng.uniform(1, 4))
        chiA, chiB = spin(0.8, along), spin(0.8, along)
        # The pair laid 100 M before the peak, in the frame the model reads it in, and its last 100 M: the
        # dynamics on the surrogate's own nodes (some 3 M apart at the end), read between them by splines
        nodes = (dim.tds > -125) & (dim.tds < 30)
        quat, phase, copA, copB = dim.get_dynamics(q, chiA, chiB, init_quat=np.array([1.0, 0, 0, 0]), init_orbphase=0.0, t_ref=BEFORE)
        read_at = lambda values: CubicSpline(dim.tds[nodes], values[nodes])(times)
        # The moment they meet, the peak of |h_22| about the orbit's axis, against the whole amplitude's peak,
        # where the surrogate's clock starts: read off the wave of the pair with these spins' parts along the
        # orbit alone, whose (2,2) needs no frame, as the grid reads it (turn.py). The orbital frequency at
        # -100 M names the wave's epoch
        rate = float(CubicSpline(dim.tds[nodes], phase[nodes]).derivative()(BEFORE))
        wave_times = np.arange(-25.0, 25.0, 0.1)
        _, h, _ = dim([q, np.array([0, 0, chiA[2]]), np.array([0, 0, chiB[2]])], fM_low=0, fM_ref=rate / math.pi, timesM=wave_times, ellMax=4,
                      precessing_opts={'init_quat': [1.0, 0, 0, 0], 'init_orbphase': 0.0})

        def peak (values):
            curve = CubicSpline(wave_times, values)
            most = int(np.argmax(values))
            roots = [float(t) for t in curve.derivative().roots() if wave_times[max(most - 1, 0)] <= t <= wave_times[min(most + 1, len(wave_times) - 1)]]
            return max(roots, key=lambda t: float(curve(t))) if roots else float(wave_times[most])

        before_peak = peak(sum(np.abs(mode) ** 2 for mode in h.values())) - peak(np.abs(h[(2, 2)]) ** 2)
        # The dynamics read on a hundredth of an M about that moment
        times = np.concatenate([np.arange(BEFORE, -before_peak - 1.0, 0.1), np.arange(-before_peak - 1.0, -before_peak + 0.005, 0.01)])
        quats = np.array([read_at(part) for part in quat])
        quats /= np.sqrt((quats * quats).sum(0))
        phases = read_at(phase)
        spinsA = read_at(copA)
        spinsB = read_at(copB)
        met = len(times) - 1
        start = 0
        laid = max(np.abs(spinsA[start] - chiA).max(), np.abs(spinsB[start] - chiB).max(), abs(phases[start]))
        axis = rotate(quats[:, met], np.array([0.0, 0, 1]))
        line = rotate(quats[:, met], np.array([math.cos(phases[met]), math.sin(phases[met]), 0]))
        across = np.cross(axis, line)
        sA = rotate(quats[:, met], spinsA[met])
        sB = rotate(quats[:, met], spinsB[met])
        truth = kick_of(q, chiA, chiB)
        heavy = np.array([sA @ line, sA @ across, sA @ axis])
        light = np.array([sB @ line, sB @ across, sB @ axis])

        def carried (moment):
            """The scene's kick: the state as they meet carried back from `moment` M before the whole peak."""
            a, b, frame, _ = stretch.carry(dynamics, q, moment, heavy, light)
            v = kick_of(q, a, b) @ frame
            return v[0] * line + v[1] * across + v[2] * axis, max(np.abs(a - chiA).max(), np.abs(b - chiB).max())

        def as_met (turn):
            """The line turned back by `turn`, the spins and the axis taken as they meet."""
            x = about(line, axis, -turn)
            y = np.cross(axis, x)
            v = kick_of(q, [sA @ x, sA @ y, sA @ axis], [sB @ x, sB @ y, sB @ axis])
            return v[0] * x + v[1] * y + v[2] * axis

        own = float(phases[met] - phases[start])
        moment = met_of(q, sA @ axis, sB @ axis)
        scene, spins_off = carried(moment)
        right, _ = carried(before_peak)
        # Each spin's turn in the frame that follows the plane, from its part in the plane there
        angle = lambda v: math.atan2(v[1], v[0])
        turned = []
        for spins in (spinsA, spinsB):
            series = np.unwrap([angle(v) for v in spins[start:met + 1]])
            turned.append(float(series[-1] - series[0]) if np.hypot(spins[start][0], spins[start][1]) > 0.02 else 0.0)
        rows.append({
            'along': bool(along), 'q': q, 'kick': float(np.linalg.norm(truth)) * C_KM_S,
            'scene': float(np.linalg.norm(scene - truth)) * C_KM_S,
            'moment_right': float(np.linalg.norm(right - truth)) * C_KM_S,
            'as_met': float(np.linalg.norm(as_met(own) - truth)) * C_KM_S,
            'fit': float(np.linalg.norm(fit_kick(q, sA, sB, axis, line) - truth)) * C_KM_S,
            'spins_off': float(spins_off), 'moment_off': moment - before_peak, 'own_turn': own, 'spinA_turn': turned[0], 'spinB_turn': turned[1],
            'tilt': math.acos(min(1.0, axis[2])), 'met_before_peak': before_peak, 'laid': float(laid),
            'in_plane': float(max(np.hypot(chiA[0], chiA[1]), np.hypot(chiB[0], chiB[1]))),
            # For the laws: the state as they meet, in the frame the pair was laid in, and the kick it owes
            'state': {
                'q': q, 'along': bool(along), 'axis': axis.tolist(), 'line': line.tolist(), 'heavy': sA.tolist(), 'light': sB.tolist(),
                'started': {'chiA': chiA.tolist(), 'chiB': chiB.tolist()},
                'kick': truth.tolist(), 'kick_error': remnant.vf(q, chiA, chiB)[1].tolist()
            }
        })
        if (index + 1) % 50 == 0:
            print(f'{index + 1} of {args.pairs}', flush=True)

    def told (name, group):
        if not group:
            return
        print(f'{name}: {len(group)} pairs, the kick {np.median([r["kick"] for r in group]):.0f} km/s (median), {max(r["kick"] for r in group):.0f} at most')
        for key, what in (('scene', 'the scene'), ('moment_right', 'its moment right'), ('as_met', 'as they meet'), ('fit', 'the fit')):
            values = np.array([r[key] for r in group])
            share = np.array([r[key] / max(r['kick'], 1.0) for r in group])
            print(f'  {what}: off by {np.median(values):.1f} km/s (median), {np.percentile(values, 90):.1f} (nine in ten), {values.max():.1f} at most; of the kick {np.median(share):.3f}, {np.percentile(share, 90):.3f}, {share.max():.3f}')
        for key, what in (('spins_off', 'the spins carried back, off the ones laid'), ('moment_off', 'the grid\'s moment less the pair\'s own, M'), ('own_turn', 'the line turned, rad'),
                          ('spinA_turn', 'the heavier\'s spin turned, rad'), ('spinB_turn', 'the lighter\'s spin turned, rad'), ('tilt', 'the axis tilted, rad'),
                          ('met_before_peak', 'they meet before the whole peak, M'), ('laid', 'the epoch, off')):
            values = np.array([r[key] for r in group])
            print(f'  {what}: {np.median(values):+.4f} (median), {values.min():+.4f} to {values.max():+.4f}, rms {math.sqrt(np.mean(values ** 2)):.4f}')

    told('spins along the orbit', [r for r in rows if r['along']])
    told('spins any way', [r for r in rows if not r['along']])
    told('spins any way, the larger part in the plane over 0.4', [r for r in rows if not r['along'] and r['in_plane'] > 0.4])
    if args.out:
        with open(args.out, 'w') as file:
            json.dump(rows, file)
    if args.checks:
        # The first pairs of each kind, for the laws (scripts/laws/pair.mjs)
        kept = [r['state'] for r in rows if r['along']][:args.checks] + [r['state'] for r in rows if not r['along']][:args.checks]
        with open(os.path.join(HERE, 'last_stretch.json'), 'w', newline='\n') as file:
            json.dump({
                'source': f'NRSur7dq4 (gwsurrogate {getattr(gwsurrogate, "__version__", "")}) and NRSur7dq4Remnant (surfinBH {surfinBH.__version__}): pairs laid 100 M before the peak (`started`, the spins in the coorbital frame there, q the heavier\'s mass over the lighter\'s), followed by the surrogate\'s own dynamics to the moment they meet, the peak of the wave\'s l = 2 part; the orbit\'s axis, the line from the lighter to the heavier and both spins there, in the frame the pair was laid in, and the kick the remnant\'s surrogate gives the pair as it was laid, in c, with its error estimate',
                'pairs': kept
            }, file, indent=1)
            file.write('\n')
        print(f'wrote {len(kept)} pairs for the laws')


if __name__ == '__main__':
    main()
