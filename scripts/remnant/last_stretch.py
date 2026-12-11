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

  the scene        the state as they meet carried back, from the moment the scene finds for it (stretch.py, meets)
  its moment right the same from the moment the pair's own path gives: what the scene's finding costs
  the aligned pair's moment
                   the same from the moment the pair with the same spins along the orbit meets: what naming the
                   moment by the pair's own orbital frequency is for
  as they meet     the line turned back by the model's own turn, the spins and the axis taken as they meet: what
                   the carry-back is for
  the fit          Lousto, Zlochower, Dotti and Volonteri's (2012), its first part along the line as they meet:
                   what the fit leaves open there, read as the line

The moment they meet is named by the orbital frequency, as a binary's epoch is: where the pair's own, along its
path, comes up to the frequency at which the (2,2) of the pair with the same spins along the orbit peaks
(turn.py's grid, read at the spins' parts along the orbit as they then stand).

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
    """Lousto, Zlochower, Dotti and Volonteri's kick (2012, eq. 12), in c, its first part along the line."""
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
    rates = np.array(grid['rate'])
    kick_of = lambda q, a, b: remnant.vf(q, a, b)[0]

    def read (values, q, heavy, light):
        """The grid read as the scene reads it, a cubic through four nodes about each (remnant_fit.ts, meetRate)."""
        a, sa = stretch.cubic_about(ratios, math.log(q))
        b, sb = stretch.cubic_about(grid['chi1'], heavy)
        c, sc = stretch.cubic_about(grid['chi2'], light)
        return float(sum(sa[i] * sb[j] * sc[k] * values[a + i, b + j, c + k] for i in range(4) for j in range(4) for k in range(4)))

    # The orbital frequency a pair with these spins along the orbit meets at, and the M before the clock's 0 it
    # meets
    rate_of = lambda q, heavy, light: read(rates, q, heavy, light)
    met_of = lambda q, heavy, light: read(mets, q, heavy, light)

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
        curves = [CubicSpline(dim.tds[nodes], values[nodes]) for values in (*quat, phase, *copA.T, *copB.T)]

        def state_at (t):
            y = np.array([float(curve(t)) for curve in curves])
            y[:4] /= np.linalg.norm(y[:4])
            return y

        # The moment they meet: the time the pair's own orbital frequency, along its path, is under the one the
        # pair with its spins' parts along the orbit meets at (the grid's, read at those parts as they then
        # stand), counted from 30 M before the clock's 0, where it is under every frequency the grid holds for
        # these pairs, to the last node the scene reads to. The one moment it comes up to that frequency, for
        # every pair drawn here; the scene's moment is the same time, of the state as they meet (stretch.py, meets)
        def short (t):
            y = state_at(t)
            return float(stretch.rate(dynamics, t, q, y)[4]) - rate_of(q, y[7], y[10])

        marks = np.append(np.arange(-30.0, float(dynamics['times'][-2]), 0.1), float(dynamics['times'][-2]))
        below = [short(t) < 0 for t in marks]
        crossings = sum(1 for one, other in zip(below[:-1], below[1:]) if one != other)
        under = 0.0
        for low, high, first, last in zip(marks[:-1], marks[1:], below[:-1], below[1:]):
            if first == last:
                under += high - low if first else 0.0
                continue
            near, far = low, high
            for _ in range(50):
                middle = 0.5 * (near + far)
                if (short(middle) < 0) == first:
                    near = middle
                else:
                    far = middle
            under += 0.5 * (near + far) - low if first else high - 0.5 * (near + far)
        before_peak = -(float(marks[0]) + under)
        times = np.append(np.arange(BEFORE, -before_peak, 0.1), -before_peak)
        states = np.array([state_at(t) for t in times])
        quats = states[:, :4].T
        phases = states[:, 4]
        spinsA = states[:, 5:8]
        spinsB = states[:, 8:11]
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
        moment = stretch.moment(dynamics, grid, q, heavy, light)
        scene, spins_off = carried(moment)
        # The hole they leave, as the scene reads it: the mass and the spin the surrogate gives the state carried
        # back, the spin brought back along that frame's axes, against the ones it gives the state they started
        # from; and both read from the state as they meet, which is what the carry-back is for
        back_a, back_b, frame, _ = stretch.carry(dynamics, q, moment, heavy, light)
        left_mass, mass_error = remnant.mf(q, chiA, chiB)
        left_spin, spin_error = remnant.chif(q, chiA, chiB)
        laid_out = lambda v: v[0] * line + v[1] * across + v[2] * axis
        spun = laid_out(remnant.chif(q, back_a, back_b)[0] @ frame)
        spun_met = laid_out(remnant.chif(q, heavy, light)[0])
        lean = lambda u, v: math.degrees(math.acos(min(1.0, float(u @ v) / float(np.linalg.norm(u) * np.linalg.norm(v)))))
        right, _ = carried(before_peak)
        aligned, _ = carried(met_of(q, heavy[2], light[2]))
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
            'aligned_moment': float(np.linalg.norm(aligned - truth)) * C_KM_S,
            'as_met': float(np.linalg.norm(as_met(own) - truth)) * C_KM_S,
            'fit': float(np.linalg.norm(fit_kick(q, sA, sB, axis, line) - truth)) * C_KM_S,
            'spins_off': float(spins_off), 'moment_off': moment - before_peak, 'aligned_off': met_of(q, heavy[2], light[2]) - before_peak, 'own_turn': own, 'spinA_turn': turned[0], 'spinB_turn': turned[1],
            'tilt': math.acos(min(1.0, axis[2])), 'met_before_peak': before_peak, 'laid': float(laid), 'crossings': crossings,
            'in_plane': float(max(np.hypot(chiA[0], chiA[1]), np.hypot(chiB[0], chiB[1]))),
            'mass_off': abs(float(remnant.mf(q, back_a, back_b)[0] - left_mass)), 'mass_as_met': abs(float(remnant.mf(q, heavy, light)[0] - left_mass)),
            'spin_off': float(np.linalg.norm(spun - left_spin)), 'spin_as_met': float(np.linalg.norm(spun_met - left_spin)), 'spin_lean': lean(spun, left_spin),
            'mass_error': float(mass_error), 'spin_error': float(np.linalg.norm(spin_error)),
            # For the laws: the state as they meet, in the frame the pair was laid in, and the kick it owes
            'state': {
                'q': q, 'along': bool(along), 'met': before_peak, 'axis': axis.tolist(), 'line': line.tolist(), 'heavy': sA.tolist(), 'light': sB.tolist(),
                'started': {'chiA': chiA.tolist(), 'chiB': chiB.tolist()},
                'mass': float(left_mass), 'mass_error': float(mass_error), 'spin': left_spin.tolist(), 'spin_error': spin_error.tolist(),
                'kick': truth.tolist(), 'kick_error': remnant.vf(q, chiA, chiB)[1].tolist()
            }
        })
        if (index + 1) % 50 == 0:
            print(f'{index + 1} of {args.pairs}', flush=True)

    def told (name, group):
        if not group:
            return
        print(f'{name}: {len(group)} pairs, the kick {np.median([r["kick"] for r in group]):.0f} km/s (median), {max(r["kick"] for r in group):.0f} at most')
        for key, what in (('scene', 'the scene'), ('moment_right', 'its moment right'), ('aligned_moment', 'the aligned pair\'s moment'), ('as_met', 'as they meet'), ('fit', 'the fit')):
            values = np.array([r[key] for r in group])
            share = np.array([r[key] / max(r['kick'], 1.0) for r in group])
            print(f'  {what}: off by {np.median(values):.1f} km/s (median), {np.percentile(values, 90):.1f} (nine in ten), {values.max():.1f} at most; of the kick {np.median(share):.3f}, {np.percentile(share, 90):.3f}, {share.max():.3f}')
        for key, what in (('spins_off', 'the spins carried back, off the ones laid'), ('moment_off', 'the scene\'s moment less the pair\'s own, M'), ('aligned_off', 'the aligned pair\'s moment less the pair\'s own, M'), ('own_turn', 'the line turned, rad'),
                          ('spinA_turn', 'the heavier\'s spin turned, rad'), ('spinB_turn', 'the lighter\'s spin turned, rad'), ('tilt', 'the axis tilted, rad'),
                          ('met_before_peak', 'they meet before the whole peak, M'), ('laid', 'the epoch, off')):
            values = np.array([r[key] for r in group])
            print(f'  {what}: {np.median(values):+.4f} (median), {values.min():+.4f} to {values.max():+.4f}, rms {math.sqrt(np.mean(values ** 2)):.4f}')
        for key, what in (("mass_off", "the mass the scene leaves, off"), ("mass_as_met", "the mass read from the state as they meet, off"), ("mass_error", "the mass's error estimate"),
                          ("spin_off", "the spin the scene leaves, off"), ("spin_as_met", "the spin read from the state as they meet, off"), ("spin_error", "the spin's error estimate"),
                          ("spin_lean", "the scene's spin leans from the model's by, degrees")):
            values = np.array([r[key] for r in group])
            print(f"  {what}: {np.median(values):.2e} (median), {np.percentile(values, 90):.2e} (nine in ten), {values.max():.2e} at most")
        print(f'  pairs whose own orbital frequency passes the one they meet at more than once: {sum(1 for r in group if r["crossings"] != 1)}')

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
                'source': f'NRSur7dq4 (gwsurrogate {getattr(gwsurrogate, "__version__", "")}) and NRSur7dq4Remnant (surfinBH {surfinBH.__version__}): pairs laid 100 M before the peak (`started`, the spins in the coorbital frame there, q the heavier\'s mass over the lighter\'s), followed by the surrogate\'s own dynamics to the moment they meet, where the pair\'s orbital frequency comes up to the one at which the (2,2) of the pair with the same spins along the orbit peaks, `met` M before the peak of the whole amplitude; the orbit\'s axis, the line from the lighter to the heavier and both spins there, in the frame the pair was laid in, and the kick, the mass (in the pair\'s) and the spin the remnant\'s surrogate gives the pair as it was laid, the kick in c, each with its error estimate',
                'pairs': kept
            }, file, indent=1)
            file.write('\n')
        print(f'wrote {len(kept)} pairs for the laws')


if __name__ == '__main__':
    main()
