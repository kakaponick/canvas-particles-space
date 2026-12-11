#!/usr/bin/env python3
"""
How far a pair's line turns over its last 100 M: what carries NRSur7dq4Remnant's frame, the coorbital one 100 M
before the peak, to the line the scene's pair meets on (src/lib/remnant_fit.ts, `turnBefore`). Writes
scripts/remnant/turn.json, which build.py lays into the scene's table and its checks.

Both ends are read off the wave. The remnant's surrogate reads its spins in the frame that turns with the orbital
phase of NRSur7dq4's waveform, half the (2,2)'s phase about the orbit's axis, at t = -100 M from the peak of the
whole amplitude, sqrt(sum |h_lm|^2) (Varma et al. 2019, arXiv:1905.09300, sections II and III); the scene's pair
meets at the peak of |h_22|, the moment SEOBNRv5HM attaches its ringing, on the line its (2,2) is long along
there (scripts/ringdown/v5_attach.py, `rel`). So the turn is the orbital phase's from the one moment to the
other, a function of the mass ratio and the two spins along the orbit, laid on a grid of q (even in ln q, 1 to
6: past it the scene's kick is the fit's alone) and of each spin, -0.998 to 0.998.

Two models give it, --model:

  nrsur    NRSur7dq4's own dynamics (gwsurrogate): the orbital phase the surrogate integrates, from -100 M to
           the peak of its |h_22|. The model the remnant's frame is defined by, fitted to numerical relativity to
           q = 4 and spins of 0.8 and extrapolating past them as the remnant's surrogate does. The environment is
           scripts/remnant/env_dynamics.sh's, and the data its NRSur7dq4.h5: --data.
  seobnr   SEOBNRv5HM (pyseobnr), its dynamics solved to convergence as the merger's tables are (v5_attach.py,
           `densify`): -(arg h_22(t_22) - arg h_22(t_all - 100 M)) / 2, t_all the peak of the whole amplitude over
           the model's seven modes and their mirrors. The environment is scripts/remnant/env.sh's.

    <python> scripts/remnant/turn.py --model nrsur --data ~/e15/nrsur/NRSur7dq4.h5 [--workers 4] [--checks 80] [--out turn.json]
    <python> scripts/remnant/turn.py --model seobnr [--scan]

--scan (seobnr) prints the turn along lines of the range instead. Under WSL: a script in the foreground of a
hidden wsl.exe, `nice -n 19`, four workers at most (v5_attach.py's header).
"""
import argparse
import json
import math
import os
import random
import sys
import time
import warnings

HERE = os.path.dirname(os.path.abspath(__file__))

# The inspiral before the peak SEOBNRv5HM is started at, in M: the last 100 M and the model's own start-up
INSPIRAL = 1500.0
# How long before the whole amplitude's peak the surrogate's frame stands, in M
BEFORE = 100.0
# The grid: q even in ln q to the end of the blend, the spins denser toward 1 along the orbit, where the last
# orbits lengthen and, as the masses part, the whole amplitude peaks later than (2,2) (9 M at q 6 and spins of
# 0.998 by SEOBNRv5HM), so the turn bends over
Q_MOST = 6.0
GRID_Q = [round(math.exp(math.log(Q_MOST) * step / 8), 6) for step in range(9)]
GRID_SPIN = [-0.998, -0.8, -0.6, -0.4, -0.2, 0.0, 0.2, 0.4, 0.55, 0.7, 0.8, 0.88, 0.94, 0.975, 0.998]
CHECK_SEED = 15
START = time.time()
TOOLS = {}


def stage (text):
    print(f'[{time.time() - START:8.1f} s] {text}', flush=True)


def by_seobnr (job):
    """The turn at one point by SEOBNRv5HM: [q, the heavier's spin along the orbit, the lighter's]."""
    q, chi1, chi2 = job
    v5_attach = TOOLS['v5_attach']
    np = v5_attach.TOOLS['np']
    from scipy.interpolate import CubicSpline
    began = time.time()
    try:
        nu = q / (1 + q) ** 2
        start = max(10.5, (256.0 / 5.0 * nu * INSPIRAL) ** 0.25) ** -1.5
        _, _, model = v5_attach.TOOLS['generate'](q, chi1, chi2, start, settings={'return_modes': v5_attach.MODES}, debug=True)
        args = v5_attach.CAPTURED['args']
        t_new, t_attach = args[0], float(args[8])
        _, whole = v5_attach.CAPTURED['result']
        step = float(t_new[1] - t_new[0])
        count = len(whole[(2, 2)])
        times = t_new[0] + step * np.arange(count)
        # The whole amplitude's peak, each mode with its mirror: the root of its slope beside the largest sample
        power = CubicSpline(times, sum(2 * np.abs(whole[mode]) ** 2 for mode in v5_attach.MODES))
        most = int(np.argmax(power(times)))
        roots = [float(t) for t in power.derivative().roots() if times[max(most - 1, 0)] <= t <= times[min(most + 1, count - 1)]]
        t_all = max(roots, key=lambda t: float(power(t))) if roots else float(times[most])
        phase = CubicSpline(times, np.unwrap(np.angle(whole[(2, 2)])))
        turn = -(float(phase(t_attach)) - float(phase(t_all - BEFORE))) / 2
        # The orbit's own turn over the same span, the dynamical phase, for what the wave's stands from it
        dynamics = model.dynamics
        moments, first = np.unique(dynamics[:, 0], return_index=True)
        orbit = CubicSpline(moments, dynamics[first, 2])
        end = min(t_attach, float(moments[-1]))
        return {
            'q': q, 'chi1': chi1, 'chi2': chi2, 'ok': True, 'turn': turn, 'orbit': float(orbit(end)) - float(orbit(t_all - BEFORE)),
            'all_after_22': t_all - t_attach, 'seconds': time.time() - began
        }
    except Exception as error:  # noqa: BLE001 - a point that fails is a row, not the end of the run
        return {'q': q, 'chi1': chi1, 'chi2': chi2, 'ok': False, 'error': f'{type(error).__name__}: {error}'}


def by_nrsur (job):
    """The turn at one point by NRSur7dq4's dynamics: [q, the heavier's spin along the orbit, the lighter's]."""
    q, chi1, chi2 = job
    import numpy as np
    from scipy.interpolate import CubicSpline
    began = time.time()
    try:
        dim = TOOLS['nrsur']
        chiA = np.array([0.0, 0.0, chi1])
        chiB = np.array([0.0, 0.0, chi2])
        # The orbital phase on the surrogate's own nodes, the pair laid 100 M before the peak: with the spins
        # along the orbit nothing precesses, and the phase is half the (2,2)'s
        _, phase, _, _ = dim.get_dynamics(q, chiA, chiB, init_quat=np.array([1.0, 0, 0, 0]), init_orbphase=0.0, t_ref=-BEFORE)
        near = (dim.tds > -BEFORE - 25) & (dim.tds < 30)
        orbit = CubicSpline(dim.tds[near], phase[near])
        # The peak of |h_22| against the whole amplitude's, which the surrogate's clock starts at: the wave on
        # a tenth of an M, each peak the root of its slope beside the largest sample. The orbital frequency at
        # -100 M names the wave's epoch
        times = np.arange(-25.0, 25.0, 0.1)
        _, h, _ = dim([q, chiA, chiB], fM_low=0, fM_ref=float(orbit.derivative()(-BEFORE)) / math.pi, timesM=times, ellMax=4,
                      precessing_opts={'init_quat': [1.0, 0, 0, 0], 'init_orbphase': 0.0})

        def peak (values):
            curve = CubicSpline(times, values)
            most = int(np.argmax(values))
            roots = [float(t) for t in curve.derivative().roots() if times[max(most - 1, 0)] <= t <= times[min(most + 1, len(times) - 1)]]
            return max(roots, key=lambda t: float(curve(t))) if roots else float(times[most])

        t_22 = peak(np.abs(h[(2, 2)]) ** 2)
        t_all = peak(sum(np.abs(mode) ** 2 for mode in h.values()))
        # On the model's own clock, whose 0 is the peak of the whole amplitude of the runs it was fitted to (the
        # model's own modes, to l = 4, peak t_all from it): the turn to the (2,2)'s peak, and the orbital frequency
        # there as the scene reads it, the frequency's fit between the nodes (stretch.py, rate)
        turn = float(orbit(t_22)) - float(orbit(-BEFORE))
        state = np.concatenate([[1.0, 0, 0, 0, 0.0], chiA, chiB])
        rate = float(TOOLS['stretch'].rate(TOOLS['dynamics'], t_22, q, state)[4])
        return {'q': q, 'chi1': chi1, 'chi2': chi2, 'ok': True, 'turn': turn, 'orbit': turn, 'met': -t_22, 'rate': rate, 'all_after_22': t_all - t_22,
                'peak_at': t_all, 'seconds': time.time() - began}
    except Exception as error:  # noqa: BLE001 - a point that fails is a row, not the end of the run
        return {'q': q, 'chi1': chi1, 'chi2': chi2, 'ok': False, 'error': f'{type(error).__name__}: {error}'}


def main ():
    parser = argparse.ArgumentParser()
    parser.add_argument('--model', choices=['nrsur', 'seobnr'], default='nrsur')
    parser.add_argument('--data', default=os.path.expanduser('~/e15/nrsur/NRSur7dq4.h5'))
    parser.add_argument('--workers', type=int, default=4)
    parser.add_argument('--scan', action='store_true')
    parser.add_argument('--checks', type=int, default=80)
    parser.add_argument('--out', default=os.path.join(HERE, 'turn.json'))
    options = parser.parse_args()
    if options.workers > 4:
        raise SystemExit('four workers at most on this machine')
    try:
        os.nice(19)
    except OSError:
        pass
    warnings.simplefilter('ignore')
    if options.model == 'seobnr':
        sys.path.insert(0, os.path.join(os.path.dirname(HERE), 'ringdown'))
        import v5_attach
        v5_attach.setup(False)
        TOOLS['v5_attach'] = v5_attach
        work = by_seobnr
        source = (f'SEOBNRv5HM (pyseobnr {v5_attach.TOOLS["version"]}), its dynamics solved to convergence: the radians a pair\'s line turns from 100 M before '
                  'the peak of the whole amplitude to the peak of |h_22|, half the (2,2)\'s phase')
    else:
        import gwsurrogate
        TOOLS['nrsur'] = gwsurrogate.LoadSurrogate(options.data)._sur_dimless
        sys.path.insert(0, HERE)
        import stretch
        TOOLS['stretch'] = stretch
        TOOLS['dynamics'] = stretch.read(options.data)
        work = by_nrsur
        source = (f'NRSur7dq4 (gwsurrogate {getattr(gwsurrogate, "__version__", "")}), its own dynamics: the radians a pair\'s line turns, the orbital phase the '
                  'surrogate integrates, from 100 M before the peak of the whole amplitude to the peak of |h_22|')
    source += '; q the heavier\'s mass over the lighter\'s, chi1 the heavier\'s spin along the orbit and chi2 the lighter\'s'
    import multiprocessing
    pool = multiprocessing.get_context('fork').Pool(options.workers) if options.workers > 1 else None

    def run (jobs, what):
        rows = []
        mapped = pool.imap(work, jobs, chunksize=1) if pool else (work(job) for job in jobs)
        for row in mapped:
            rows.append(row)
            if len(rows) % 100 == 0 or len(rows) == len(jobs):
                stage(f'{what}: {len(rows)} of {len(jobs)}')
        return rows

    if options.scan:
        spins = [-0.998, -0.9, -0.75, -0.5, -0.25, 0.0, 0.25, 0.5, 0.7, 0.8, 0.87, 0.92, 0.95, 0.97, 0.985, 0.998]
        lines = []
        for q in (1.0, 2.5, 6.0):
            lines += [(q, chi, chi) for chi in spins] + [(q, chi, -0.5) for chi in spins] + [(q, 0.3, chi) for chi in spins]
        lines += [(q, 0.9, 0.2) for q in (1.0, 1.2, 1.5, 2.0, 2.5, 3.0, 4.0, 5.0, 6.0)]
        for row in run(lines, 'the scan'):
            print(row if not row['ok'] else f"q {row['q']:6.3f} chi1 {row['chi1']:7.3f} chi2 {row['chi2']:7.3f}  turn {row['turn']:9.5f}  orbit's own {row['orbit']:9.5f}  "
                  f"whole peak {row['all_after_22']:+.3f} M after (2,2)'s  {row['seconds']:.1f} s", flush=True)
        return

    if options.model != 'nrsur':
        raise SystemExit('the grid is NRSur7dq4\'s: --model seobnr takes --scan')
    grid = [(q, chi1, chi2) for q in GRID_Q for chi1 in GRID_SPIN for chi2 in GRID_SPIN]
    rng = random.Random(CHECK_SEED)
    checks = [(round(math.exp(rng.uniform(0, math.log(Q_MOST))), 6), round(rng.uniform(-0.998, 0.998), 6), round(rng.uniform(-0.998, 0.998), 6))
              for _ in range(options.checks)]
    stage(f'{options.model}: {len(grid)} points of the grid and {len(checks)} check points on {options.workers} workers')
    rows = run(grid, 'the grid')
    check_rows = run(checks, 'the check points')
    failed = [row for row in rows + check_rows if not row['ok']]
    if failed:
        print(json.dumps(failed[:10], indent=1))
        raise SystemExit(f'{len(failed)} points failed')
    laid = lambda key: [[[rows[(a * len(GRID_SPIN) + b) * len(GRID_SPIN) + c][key] for c in range(len(GRID_SPIN))] for b in range(len(GRID_SPIN))]
                        for a in range(len(GRID_Q))]
    seconds = sorted(row['seconds'] for row in rows)
    with open(options.out, 'w', newline='\n') as file:
        json.dump({
            'source': source, 'model': options.model,
            'grid': {'q': GRID_Q, 'chi1': GRID_SPIN, 'chi2': GRID_SPIN, 'turn': laid('turn'), 'met': laid('met'), 'rate': laid('rate')},
            'checks': [{key: row[key] for key in ('q', 'chi1', 'chi2', 'turn', 'met', 'rate')} for row in check_rows],
            'orbit_apart': max(abs(row['turn'] - row['orbit']) for row in rows + check_rows),
            'met': [min(row['met'] for row in rows), max(row['met'] for row in rows)],
            'rate': [min(row['rate'] for row in rows), max(row['rate'] for row in rows)],
            'peak_at': [min(row['peak_at'] for row in rows), max(row['peak_at'] for row in rows)]
        }, file, indent=1)
        file.write('\n')
    stage(f'median {seconds[len(seconds) // 2]:.2f} s a point; the turn {min(r["turn"] for r in rows):.3f} to {max(r["turn"] for r in rows):.3f} rad; '
          f'they meet {min(r["met"] for r in rows):+.2f} to {max(r["met"] for r in rows):+.2f} M before the clock\'s 0, at {min(r["rate"] for r in rows):.4f} to {max(r["rate"] for r in rows):.4f} rad a M')
    print(f'DONE {options.out}', flush=True)


if __name__ == '__main__':
    main()
