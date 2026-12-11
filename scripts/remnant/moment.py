#!/usr/bin/env python3
"""
When a pair with spins in the orbit's plane meets, against the pair with the same spins along the orbit alone,
on NRSur7dq4's own clock (its 0 the peak of the whole amplitude of the runs it was fitted to): the numbers behind
`meetsBefore` (src/lib/remnant_fit.ts) and docs/scene/waves.md, "The merger".

The scene's pair meets where the wave of the pair with the same spins along the orbit peaks in (2,2). Which
moment of a pair with spins in the plane is that one? Three marks of it are read here for each pair drawn, off
the model's coorbital modes and its dynamics, and held against the same pair with its spins along the orbit
alone:

  the (2,2)'s peak    where |h_22|^2 + |h_2-2|^2 of the frame that follows the plane is largest: the top of a
                      flat curve, which a hundredth of the amplitude moves by an M
  the whole's peak    where the sum over every mode is largest
  the frequency       where the orbital frequency, the rate of the orbital phase the dynamics integrate, reaches
                      what the aligned pair's is at its (2,2)'s peak: a curve that climbs through the merger

Each peak is the root of a cubic's slope beside the largest sample, the wave's samples 0.3 M apart there; every
top within a hundredth of the largest is counted, a curve with two tops having no one peak.

    ~/e15/gws/bin/python -I scripts/remnant/moment.py <NRSur7dq4.h5> [--pairs 240] [--workers 3] [--seed 15]

The environment is scripts/remnant/env_dynamics.sh's. Under WSL, `nice -n 19`, three workers at most.
"""
import argparse
import math
import os
import warnings

import numpy as np

TOOLS = {}


def marks (job):
    """A pair's marks and its aligned pair's: [q, chiA, chiB] laid 100 M before the peak."""
    from gwsurrogate.new.precessing_surrogate import coorb_spins_from_copr_spins, normalize_spin, splinterp_many
    from gwsurrogate.new.surrogate import _splinterp_Cwrapper
    from scipy.interpolate import CubicSpline
    dim = TOOLS['dim']
    times = dim.t_coorb
    keep = (times > -30) & (times < 20)
    near = times[keep]
    places = {mode: index for index, mode in enumerate(dim.mode_list)}
    nodes = (dim.tds > -60) & (dim.tds < 30)

    def read (q, chiA, chiB):
        _, phase, copA, copB, _ = dim.dynamics_sur(q, chiA, chiB, init_orbphase=0.0, init_quat=np.array([1.0, 0, 0, 0]), t_ref=-100.0)
        orbit = CubicSpline(dim.tds[nodes], phase[nodes])
        copA = splinterp_many(times, dim.tds, copA.T).T
        copB = splinterp_many(times, dim.tds, copB.T).T
        normalize_spin(copA, np.linalg.norm(chiA))
        normalize_spin(copB, np.linalg.norm(chiB))
        coorbA, coorbB = coorb_spins_from_copr_spins(copA, copB, _splinterp_Cwrapper(times, dim.tds, phase))
        h = dim.coorb_sur(q, coorbA, coorbB, ellMax=4)
        return h, orbit

    def tops (values):
        """Every top of a curve within a hundredth of its largest, the largest first."""
        curve = CubicSpline(near, values)
        found = [(float(curve(root)), float(root)) for root in curve.derivative().roots() if near[0] < root < near[-1] and float(curve.derivative(2)(root)) < 0]
        most = max(found)[0]
        return [moment for height, moment in sorted(found, reverse=True) if height > 0.98 * most]

    q, chiA, chiB = job
    h, orbit = read(q, chiA, chiB)
    aligned, aligned_orbit = read(q, np.array([0, 0, chiA[2]]), np.array([0, 0, chiB[2]]))
    power = lambda modes: np.abs(modes[places[(2, 2)]][keep]) ** 2 + np.abs(modes[places[(2, -2)]][keep]) ** 2
    whole = lambda modes: sum(np.abs(row[keep]) ** 2 for row in modes)
    own = tops(power(h))
    theirs = tops(power(aligned))
    rate = orbit.derivative()
    wanted = float(aligned_orbit.derivative()(theirs[0]))
    # Where the pair's own orbital frequency reaches the aligned pair's at its peak: the first such moment on
    # a hundredth of an M
    fine = np.arange(-30.0, 15.0, 0.01)
    past = np.nonzero(rate(fine) >= wanted)[0]
    reached = float(fine[past[0]]) if len(past) else float('nan')
    return {
        'q': q, 'in_plane': float(max(np.hypot(chiA[0], chiA[1]), np.hypot(chiB[0], chiB[1]))),
        'own': own[0], 'own_tops': len(own), 'flat': float((power(h) >= 0.9801 * power(h).max()).sum() * (near[-1] - near[0]) / (len(near) - 1)), 'aligned': theirs[0], 'aligned_tops': len(theirs),
        'whole': tops(whole(h))[0], 'aligned_whole': tops(whole(aligned))[0],
        'reached': reached, 'rate': wanted,
        # The line's angle from the one mark to the other, by the pair's own orbital phase
        'phase_peak': float(orbit(own[0]) - orbit(theirs[0])), 'phase_reached': float(orbit(reached) - orbit(theirs[0])) if len(past) else float('nan')
    }


def main ():
    parser = argparse.ArgumentParser()
    parser.add_argument('nrsur')
    parser.add_argument('--pairs', type=int, default=240)
    parser.add_argument('--workers', type=int, default=3)
    parser.add_argument('--seed', type=int, default=15)
    args = parser.parse_args()
    if args.workers > 3:
        raise SystemExit('three workers at most on this machine')
    try:
        os.nice(19)
    except OSError:
        pass
    warnings.simplefilter('ignore')
    import gwsurrogate
    TOOLS['dim'] = gwsurrogate.LoadSurrogate(args.nrsur)._sur_dimless
    rng = np.random.default_rng(args.seed)

    def spin ():
        size = rng.uniform(0, 0.8)
        cos = rng.uniform(-1, 1)
        angle = rng.uniform(0, 2 * math.pi)
        sin = math.sqrt(1 - cos * cos)
        return size * np.array([sin * math.cos(angle), sin * math.sin(angle), cos])

    jobs = [(float(rng.uniform(1, 4)), spin(), spin()) for _ in range(args.pairs)]
    import multiprocessing
    with multiprocessing.get_context('fork').Pool(args.workers) as pool:
        rows = pool.map(marks, jobs, chunksize=4)

    def told (what, values):
        values = np.array([v for v in values if not math.isnan(v)])
        sized = np.sort(np.abs(values))
        print(f'  {what}: {np.median(values):+.3f} (median), {values.min():+.2f} to {values.max():+.2f}; its size half under {sized[len(sized) // 2]:.3f}, '
              f'three in four under {sized[3 * len(sized) // 4]:.3f}, nine in ten under {sized[9 * len(sized) // 10]:.3f}')

    print(f'{len(rows)} pairs, q 1 to 4, spins to 0.8 any way, on the model\'s clock (M from the peak of the whole amplitude it was fitted to)')
    told('the aligned pair\'s (2,2) peaks at, M', [r['aligned'] for r in rows])
    told('the aligned pair\'s whole amplitude, of the model\'s modes, peaks at, M', [r['aligned_whole'] for r in rows])
    told('the pair\'s own whole amplitude peaks at, M', [r['whole'] for r in rows])
    told('the pair\'s own (2,2)\'s peak less the aligned pair\'s, M', [r['own'] - r['aligned'] for r in rows])
    told('the same, as the line\'s angle, rad', [r['phase_peak'] for r in rows])
    told('where its orbital frequency reaches the aligned pair\'s at the peak, less the aligned pair\'s peak, M', [r['reached'] - r['aligned'] for r in rows])
    told('the same, as the line\'s angle, rad', [r['phase_reached'] for r in rows])
    told('the orbital frequency there, rad a M', [r['rate'] for r in rows])
    told('how long the pair\'s (2,2) stays within a hundredth of its top\'s amplitude, M', [r['flat'] for r in rows])
    print(f'  pairs whose (2,2) has two tops within a hundredth of each other: {sum(r["own_tops"] > 1 for r in rows)} with spins any way, {sum(r["aligned_tops"] > 1 for r in rows)} of their aligned pairs')
    strong = [r for r in rows if r['in_plane'] > 0.4]
    print(f'with a part in the plane over 0.4, {len(strong)} pairs:')
    told('the pair\'s own (2,2)\'s peak less the aligned pair\'s, M', [r['own'] - r['aligned'] for r in strong])
    told('where its orbital frequency reaches the aligned pair\'s, less the aligned pair\'s peak, M', [r['reached'] - r['aligned'] for r in strong])
    told('the same, as the line\'s angle, rad', [r['phase_reached'] for r in strong])


if __name__ == '__main__':
    main()
