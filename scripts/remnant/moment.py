#!/usr/bin/env python3
"""
When a pair with spins in the orbit's plane meets, against the pair with the same spins along the orbit alone:
the number behind the simplification over `meetsBefore` (src/lib/remnant_fit.ts) and docs/scene/waves.md, "The
merger".

The scene reads the moment two meet, the peak of |h_22| counted from the peak of the whole amplitude, off the wave
of the pair with the same spins along the orbit and none in its plane (turn.py's grid), as the merger's own tables
read every pair. Here pairs are drawn with spins any way, and the same peak is read off NRSur7dq4's coorbital
modes of each pair itself, |h_22|^2 + |h_2-2|^2 in the frame that follows the orbit's plane, and of its pair with
the spins along the orbit alone. The wave's samples stand 0.3 M apart about the peak, each peak the root of a
cubic's slope beside the largest sample.

    ~/e15/gws/bin/python -I scripts/remnant/moment.py <NRSur7dq4.h5> [pairs, 120]

11.12.2026, 120 pairs, q 1 to 4 and spins to 0.8: the two moments part by 1.7 M (the median of the size; 3.0
three in four, 5.8 nine in ten), either way. The environment is scripts/remnant/env_dynamics.sh's.
"""
import math
import sys
import warnings

import numpy as np


def main ():
    warnings.simplefilter('ignore')
    import gwsurrogate
    from gwsurrogate.new.precessing_surrogate import coorb_spins_from_copr_spins, normalize_spin, splinterp_many
    from gwsurrogate.new.surrogate import _splinterp_Cwrapper
    from scipy.interpolate import CubicSpline

    dim = gwsurrogate.LoadSurrogate(sys.argv[1])._sur_dimless
    pairs = int(sys.argv[2]) if len(sys.argv) > 2 else 120
    times = dim.t_coorb
    keep = (times > -25) & (times < 25)
    places = {mode: index for index, mode in enumerate(dim.mode_list)}

    def modes (q, chiA, chiB):
        """The coorbital modes of a pair laid 100 M before the peak, as the model assembles them."""
        _, phase, copA, copB, _ = dim.dynamics_sur(q, chiA, chiB, init_orbphase=0.0, init_quat=np.array([1.0, 0, 0, 0]), t_ref=-100.0)
        copA = splinterp_many(times, dim.tds, copA.T).T
        copB = splinterp_many(times, dim.tds, copB.T).T
        normalize_spin(copA, np.linalg.norm(chiA))
        normalize_spin(copB, np.linalg.norm(chiB))
        coorbA, coorbB = coorb_spins_from_copr_spins(copA, copB, _splinterp_Cwrapper(times, dim.tds, phase))
        return dim.coorb_sur(q, coorbA, coorbB, ellMax=4)

    def peak (values):
        curve = CubicSpline(times[keep], values)
        most = int(np.argmax(values))
        near = times[keep]
        roots = [float(root) for root in curve.derivative().roots() if near[max(most - 1, 0)] <= root <= near[min(most + 1, len(near) - 1)]]
        return max(roots, key=lambda root: float(curve(root))) if roots else float(near[most])

    def moment (h):
        """The M the peak of |h_22| comes before the peak of the whole amplitude."""
        whole = sum(np.abs(row[keep]) ** 2 for row in h)
        return peak(whole) - peak(np.abs(h[places[(2, 2)]][keep]) ** 2 + np.abs(h[places[(2, -2)]][keep]) ** 2)

    rng = np.random.default_rng(15)

    def spin ():
        size = rng.uniform(0, 0.8)
        cos = rng.uniform(-1, 1)
        angle = rng.uniform(0, 2 * math.pi)
        sin = math.sqrt(1 - cos * cos)
        return size * np.array([sin * math.cos(angle), sin * math.sin(angle), cos])

    apart = []
    for _ in range(pairs):
        q = float(rng.uniform(1, 4))
        chiA, chiB = spin(), spin()
        apart.append(moment(modes(q, chiA, chiB)) - moment(modes(q, np.array([0, 0, chiA[2]]), np.array([0, 0, chiB[2]]))))
    sized = np.sort(np.abs(apart))
    print(f'{pairs} pairs, q 1 to 4, spins to 0.8 any way: the moment a pair meets by its own wave less that of its pair with the spins along the orbit alone, '
          f'{np.median(apart):+.3f} M (median), {min(apart):+.2f} to {max(apart):+.2f}; its size half under {sized[len(sized) // 2]:.2f} M, '
          f'three in four under {sized[3 * len(sized) // 4]:.2f}, nine in ten under {sized[9 * len(sized) // 10]:.2f}')


if __name__ == '__main__':
    main()
