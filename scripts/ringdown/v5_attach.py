#!/usr/bin/env python3
"""
SEOBNRv5HM's own phase of each mode at its attachment, against the (2,2)'s, over a grid of mass ratios and
aligned spins: the numbers the scene's merger ringing reads where the paper gives no closed form (Pompili et
al. 2023, arXiv:2303.18039: the merger-ringdown ansatz, eqs. 50-58, starts each mode at the phase its EOB
inspiral has at t_match, and for (3,2) and (4,3) that phase against (2,2)'s and (3,3)'s also sets the
spheroidal mode's amplitude, eqs. 73-84). The scene's tables are made from what it writes by
scripts/ringdown/v5_table.mjs.

Runs unattended on Linux with the internet from a clean Python 3.10 or newer (the python:3.11 image): pip
cannot install pyseobnr there (it builds pygsl_lite from source, which wants GSL's headers and SWIG and fails
under setuptools 84 and newer), so the script fetches micromamba, makes an environment of conda-forge's
prebuilt pyseobnr 0.3.7 in ./env and runs again in it; downloads the qnm package's mode data; runs the model at
every point of the grid and at some points between, on every core; and writes one JSON table into the working
directory, and every 100 points the points so far beside it. A line per stage with its time, and last
`DONE <path>`.

    python v5_attach.py [--out v5hm_attach.json] [--workers N] [--quick] [--skip-install]

The environment made by hand instead, and the script run in it:

    curl -Ls https://micro.mamba.pm/api/micromamba/linux-64/latest | tar -xj bin/micromamba
    bin/micromamba create -y -p ./env -c conda-forge python=3.11 pyseobnr=0.3.7
    ./env/bin/python v5_attach.py --skip-install

What it writes, for each point (q = m1 / m2 >= 1, chi1 and chi2 the z spins of the heavier and the lighter):
  - t_attach, the model's attachment time (the peak of |h22|), and the orbital phase Phi of its dynamics there
    and 10 M before (where (5,5) attaches): Phi is the angle of the vector from the lighter body to the
    heavier, and the modes of a circular inspiral go as e^{-i m Phi};
  - lag: how far the (2,2)'s phase at t_attach has fallen from pi - 2 Phi, followed continuously from the
    waveform's start, where it is near 0. Near the merger the dynamics' orbit runs on while the wave slows to
    its tones, and the lag reaches past half a turn at high spins, where a phase read against the orbit at
    t_attach alone takes either end of the (2,2)'s axis;
  - for each mode at its t_match, from the inspiral modes with their NQC corrections on the fine dynamics, as
    compute_IMR_modes reads them (a spline over five samples either side): |h_lm|, its time derivative, the
    phase of h_lm and its time derivative (the frequency); psi = phase + m Phi wrapped to (-pi, pi], the
    mode's phase against the orbit there; and rel, its phase in the frame turned with the (2,2)'s axis, in
    which (2,2) stands at pi at t_attach and the end of its axis that was the heavier body's while the orbit
    led the wave stays the heavier's: rel = phase - (m / 2) a22 + (m / 2) pi, wrapped, a22 the (2,2)'s phase at
    t_attach followed continuously from the start; the strain in pyseobnr's units, r h / M with the nu it
    carries;
  - at the points between the grid's (the check points), the model's whole modes h_lm at some times from
    t_attach (the samples nearest, their exact times), for holding the scene's merger-ringdown against the
    model itself, there and between the grid's points;
  - the remnant's mass and spin the model uses (UIB2016 and HBR2016).
Times are in M, the total mass.
"""

import argparse
import json
import math
import os
import platform
import random
import subprocess
import sys
import time

# One thread a process: the grid is spread over the cores by processes
for name in ('OMP_NUM_THREADS', 'OPENBLAS_NUM_THREADS', 'MKL_NUM_THREADS', 'NUMBA_NUM_THREADS'):
    os.environ.setdefault(name, '1')

VERSION = '0.3.7'
ENVIRONMENT = 'env'
MODES = [(2, 2), (2, 1), (3, 3), (3, 2), (4, 4), (4, 3), (5, 5)]
# The grid, out to the scene's reach (a second hole's Size runs to 1100 main hole radii, and 0.01 is q 100;
# spins run to Thorne's 0.998): q denser where the odd modes rise from 0 and the phases turn fastest, the spins
# denser towards 1, where the plunge lengthens and the phases against (2,2) turn by up to a radian between 0.75
# and 0.99, and at spins near 1 still by up to 1.7 radians from q 50 to 99
GRID_Q = [1.0, 1.25, 1.5, 2.0, 2.5, 3.0, 4.0, 5.0, 6.5, 8.0, 10.0, 13.0, 19.0, 30.0, 40.0, 50.0, 70.0, 99.0,
          150.0, 250.0, 400.0, 700.0, 1100.0]
GRID_SPIN = [-0.998, -0.99, -0.9, -0.75, -0.5, -0.25, 0.0, 0.2, 0.4, 0.55, 0.7, 0.8, 0.87, 0.92, 0.95, 0.97, 0.98,
             0.99, 0.998]
QUICK_Q = [1.0, 3.0]
QUICK_SPIN = [-0.5, 0.0, 0.8]
# Points between the grid's, drawn once from a fixed seed: q from 1 to 1100 evenly in log q, the spins evenly
# over the grid's
CHECKS = 300
QUICK_CHECKS = 3
CHECK_SEED = 20261209
# Times after t_attach at which the whole modes are sampled at the check points, in M
SAMPLES = [-10.0, 0.0, 5.0, 10.0, 15.0, 20.0, 30.0, 40.0, 50.0]
# The inspiral before the attachment, in M, from which the starting frequency follows
INSPIRAL = 4000.0
# Seconds one point may take before it is given up
POINT_LIMIT = 300

START = time.time()


def stage (text):
    print(f'[{time.time() - START:8.1f} s] {text}', flush=True)


def install (argv):
    """pyseobnr from conda-forge's prebuilt packages in an environment of micromamba's, then the script again in
    that environment's Python."""
    stage('fetching micromamba')
    subprocess.check_call('curl -Ls https://micro.mamba.pm/api/micromamba/linux-64/latest | tar -xj bin/micromamba',
                          shell=True)
    stage(f'making ./{ENVIRONMENT}: python 3.11 and pyseobnr {VERSION} from conda-forge')
    subprocess.check_call(['bin/micromamba', 'create', '-y', '-q', '-p', f'./{ENVIRONMENT}', '-c', 'conda-forge',
                           'python=3.11', f'pyseobnr={VERSION}'])
    python = os.path.abspath(os.path.join(ENVIRONMENT, 'bin', 'python'))
    stage(f'running again in {python}')
    os.execv(python, [python, os.path.abspath(__file__), '--skip-install', *argv])


def omega_start (q):
    """The orbital frequency some INSPIRAL M before the merger at leading order, r^4 = (256 / 5) nu T, kept at
    r >= 10.5 M (v5HM starts no closer than 10 M)."""
    nu = q / (1 + q) ** 2
    r = max(10.5, (256.0 / 5.0 * nu * INSPIRAL) ** 0.25)
    return r ** -1.5


def wrap (angle):
    return (angle + math.pi) % (2 * math.pi) - math.pi


# Filled by setup(): what compute_IMR_modes was handed and gave back in the last run
CAPTURED = {}
TOOLS = {}


def setup ():
    """Imports pyseobnr and wraps compute_IMR_modes where the v5HM model calls it, to keep its arguments."""
    import numpy as np
    from scipy.interpolate import InterpolatedUnivariateSpline
    import pyseobnr
    import pyseobnr.models.SEOBNRv5HM as v5
    from pyseobnr.generate_waveform import generate_modes_opt
    from pyseobnr.eob.waveform import compute_hlms

    original = v5.compute_IMR_modes

    def keep (*args, **kwargs):
        result = original(*args, **kwargs)
        CAPTURED.clear()
        CAPTURED.update(args=args, kwargs=kwargs, result=result)
        return result

    v5.compute_IMR_modes = keep
    TOOLS.update(
        np=np, spline=InterpolatedUnivariateSpline, generate=generate_modes_opt,
        final_mass=compute_hlms.bbh_final_mass_non_precessing_UIB2016,
        final_spin=compute_hlms.bbh_final_spin_non_precessing_HBR2016,
        version=getattr(pyseobnr, '__version__', VERSION)
    )


def at (times, values, when, phase):
    """A quantity and its time derivative at `when`, by a cubic spline over five samples either side of the
    nearest, as compute_IMR_modes reads its input values (the phase unwrapped first)."""
    np = TOOLS['np']
    index = int(np.argmin(np.abs(times - when)))
    left = max(0, index - 5)
    right = min(index + 5, len(times))
    part = np.unwrap(values[left:right]) if phase else values[left:right]
    spline = TOOLS['spline'](times[left:right], part)
    return float(spline(when)), float(spline.derivative()(when))


def point (q, chi1, chi2, samples):
    np = TOOLS['np']
    began = time.time()
    m1 = q / (1 + q)
    m2 = 1 / (1 + q)
    settings = {'return_modes': MODES}
    w0 = omega_start(q)
    _, _, model = TOOLS['generate'](q, chi1, chi2, w0, settings=settings, debug=True)
    args = CAPTURED['args']
    t_new, t_fine, fine, t_attach = args[0], args[2], args[3], float(args[8])
    _, whole = CAPTURED['result']
    dynamics = model.dynamics
    # The orbital phase, on strictly rising times (the coarse and fine dynamics meet at a sample)
    times, first = np.unique(dynamics[:, 0], return_index=True)
    phases = dynamics[first, 2]
    near = (times > t_attach - 40) & (times < t_attach + 10)
    orbit_t = times[near]
    orbit_phi = phases[near]
    orbit = {}
    for key, when in (('phi', t_attach), ('phi55', t_attach - 10)):
        value, rate = at(orbit_t, orbit_phi, when, False)
        orbit[key] = value
        orbit[key.replace('phi', 'omega')] = rate
    # The whole modes stand on a grid from t_new[0] by dt; sample i at t_new[0] + i dt
    dt = float(t_new[1] - t_new[0])
    count = len(whole[(2, 2)])
    t_whole = t_new[0] + dt * np.arange(count)
    attach = {}
    for (l, m) in MODES:
        mode = fine[(l, m)]
        when = t_attach - 10 if (l, m) == (5, 5) else t_attach
        amp, damp = at(t_fine, np.abs(mode), when, False)
        phase, omega = at(t_fine, np.angle(mode), when, True)
        phi = orbit['phi55'] if (l, m) == (5, 5) else orbit['phi']
        attach[f'{l},{m}'] = {'t_match': when - t_attach, 'amp': amp, 'damp': damp, 'phase': phase, 'omega': omega,
                              'psi': wrap(phase + m * phi)}
    # The (2,2)'s phase from the waveform's start to t_attach, unwrapped, in the turn where it stands within half
    # a turn of pi - 2 Phi at the start: the branch of its half, which end of its axis is the heavier's. It gives
    # the turn alone; the phase is the one the model attaches to, read off the fine modes
    upto = min(count, int(np.searchsorted(t_whole, t_attach)) + 6)
    a22_series = np.unwrap(np.angle(whole[(2, 2)][:upto]))
    phi0 = float(np.interp(t_whole[0], times, phases))
    a22_series -= 2 * math.pi * round((a22_series[0] + 2 * phi0 - math.pi) / (2 * math.pi))
    a22_near = float(np.interp(t_attach, t_whole[:upto], a22_series))
    phase22 = attach['2,2']['phase']
    a22 = phase22 + 2 * math.pi * round((a22_near - phase22) / (2 * math.pi))
    lag = a22 + 2 * orbit['phi'] - math.pi
    for (l, m) in MODES:
        entry = attach[f'{l},{m}']
        entry['rel'] = wrap(entry['phase'] - m / 2 * a22 + m / 2 * math.pi)
    row = {
        'q': q, 'chi1': chi1, 'chi2': chi2, 'ok': True, 'seconds': time.time() - began, 'omega_start': w0,
        't_attach': t_attach, 'peak_after_attach': float(t_whole[int(np.argmax(np.abs(whole[(2, 2)])))] - t_attach),
        'lag': lag, 'final_mass': float(TOOLS['final_mass'](m1, m2, chi1, chi2)),
        'final_spin': float(TOOLS['final_spin'](m1, m2, chi1, chi2, version='M3J4')),
        'orbit': orbit, 'attach': attach
    }
    if samples:
        ringdown = {}
        for (l, m) in MODES:
            rows = []
            for after in SAMPLES:
                index = int(round((t_attach + after - t_new[0]) / dt))
                if 0 <= index < count:
                    value = complex(whole[(l, m)][index])
                    rows.append([float(t_whole[index] - t_attach), value.real, value.imag])
            ringdown[f'{l},{m}'] = rows
        row['ringdown'] = ringdown
    return row


def guarded (job):
    """One point, its failure kept as a row, and given up after POINT_LIMIT seconds (Linux's alarm)."""
    q, chi1, chi2, samples = job
    alarm = hasattr(__import__('signal'), 'SIGALRM')
    if alarm:
        import signal

        def give_up (signum, frame):
            raise TimeoutError(f'over {POINT_LIMIT} s')

        signal.signal(signal.SIGALRM, give_up)
        signal.alarm(POINT_LIMIT)
    try:
        return point(q, chi1, chi2, samples)
    except Exception as error:  # noqa: BLE001 - a point that fails is a row of the table, not the end of the run
        return {'q': q, 'chi1': chi1, 'chi2': chi2, 'ok': False, 'error': f'{type(error).__name__}: {error}'}
    finally:
        if alarm:
            signal.alarm(0)


def shrink (value):
    """Floats to ten significant digits, for a table a third the size."""
    if isinstance(value, float):
        return float(f'{value:.10g}')
    if isinstance(value, dict):
        return {key: shrink(item) for key, item in value.items()}
    if isinstance(value, (list, tuple)):
        return [shrink(item) for item in value]
    return value


def checks (count):
    """Points between the grid's, the same every run."""
    draw = random.Random(CHECK_SEED)
    points = []
    for _ in range(count):
        q = round(math.exp(draw.uniform(0.0, math.log(GRID_Q[-1]))), 4)
        points.append((q, round(draw.uniform(GRID_SPIN[0], GRID_SPIN[-1]), 4), round(draw.uniform(GRID_SPIN[0], GRID_SPIN[-1]), 4)))
    return points


def main ():
    parser = argparse.ArgumentParser(description='SEOBNRv5HM attachment phases over a grid')
    parser.add_argument('--out', default='v5hm_attach.json')
    parser.add_argument('--workers', type=int, default=os.cpu_count() or 1)
    parser.add_argument('--quick', action='store_true', help='a grid of 18 points and 3 check points, to try the run')
    parser.add_argument('--skip-install', action='store_true')
    argv = sys.argv[1:]
    if argv[:1] == ['--']:
        argv = argv[1:]
    options = parser.parse_args(argv)
    out = os.path.abspath(options.out)
    stage(f'python {platform.python_version()} on {platform.platform()}, {os.cpu_count()} cores, writing {out}')

    if not options.skip_install:
        install(argv)
    stage('fetching the qnm package\'s mode data')
    import qnm
    try:
        qnm.download_data()
        stage('qnm data in place')
    except Exception as error:  # noqa: BLE001 - without the data qnm solves each mode's spin sequence itself
        stage(f'qnm data not fetched ({type(error).__name__}: {error}); qnm solves the modes itself')
    for (l, m) in MODES:
        for each in (m, -m):
            qnm.modes_cache(s=-2, l=l, m=each, n=0)
    stage('qnm modes loaded: l, m and l, -m of every mode')

    setup()
    stage(f'pyseobnr {TOOLS["version"]} imported, compute_IMR_modes wrapped')
    first = guarded((3.0, 0.5, 0.3, True))
    if not first['ok']:
        stage(f'the first point failed: {first["error"]}')
        sys.exit(1)
    stage(f'first point (q 3, chi 0.5, 0.3) in {first["seconds"]:.2f} s: t_attach {first["t_attach"]:.2f} M, '
          f'|h22| peaks {first["peak_after_attach"]:+.2f} M from it, lag {first["lag"]:+.4f}, '
          f'rel22 {first["attach"]["2,2"]["rel"]:+.6f} (pi), rel33 {first["attach"]["3,3"]["rel"]:+.4f}')
    # The phases forget where the inspiral began: the same point from twice as far
    global INSPIRAL
    INSPIRAL *= 2
    longer = guarded((3.0, 0.5, 0.3, False))
    INSPIRAL /= 2
    if longer['ok']:
        moved = max(abs(wrap(longer['attach'][key]['rel'] - first['attach'][key]['rel'])) for key in first['attach'])
        stage(f'from twice as long an inspiral the phases against (2,2) move {moved:.2e} rad at most, '
              f'the lag {longer["lag"] - first["lag"]:+.2e}, in {longer["seconds"]:.2f} s')
    else:
        moved = None
        stage(f'the longer inspiral failed: {longer["error"]}')

    qs = QUICK_Q if options.quick else GRID_Q
    spins = QUICK_SPIN if options.quick else GRID_SPIN
    jobs = [(q, chi1, chi2, False) for q in qs for chi1 in spins for chi2 in spins]
    jobs += [(q, chi1, chi2, True) for (q, chi1, chi2) in checks(QUICK_CHECKS if options.quick else CHECKS)]
    stage(f'{len(jobs)} points on {options.workers} workers')
    partial = out.replace('.json', '') + '.partial.json'
    rows = []
    began = time.time()

    def keep (row):
        rows.append(row)
        if len(rows) % 50 == 0 or len(rows) == len(jobs):
            left = (time.time() - began) / len(rows) * (len(jobs) - len(rows))
            stage(f'{len(rows)} of {len(jobs)} points, some {left:.0f} s left')
        # The points done so far, every 100, beside the table: what a run stopped by its time limit still leaves
        if len(rows) % 100 == 0 and len(rows) < len(jobs):
            with open(partial + '.part', 'w') as file:
                json.dump(shrink({'model': 'SEOBNRv5HM', 'partial': True, 'points': rows}), file, separators=(',', ':'))
            os.replace(partial + '.part', partial)

    if options.workers > 1:
        import multiprocessing
        context = multiprocessing.get_context('fork')
        with context.Pool(options.workers) as pool:
            for row in pool.imap(guarded, jobs, chunksize=2):
                keep(row)
    else:
        for job in jobs:
            keep(guarded(job))
    done = [row for row in rows if row['ok']]
    failed = [row for row in rows if not row['ok']]
    seconds = sorted(row['seconds'] for row in done)
    if seconds:
        stage(f'{len(done)} points done, {len(failed)} failed; a waveform took {seconds[len(seconds) // 2]:.2f} s '
              f'(median), {seconds[-1]:.2f} s at most')
    for row in failed[:10]:
        stage(f'failed at q {row["q"]}, chi {row["chi1"]}, {row["chi2"]}: {row["error"]}')
    off = max((abs(wrap(row['attach']['2,2']['rel'] - math.pi)) for row in done), default=0.0)
    stage(f'(2,2) stands at pi to {off:.1e} rad at every point')

    grid_count = len(qs) * len(spins) * len(spins)
    table = {
        'model': 'SEOBNRv5HM', 'pyseobnr': TOOLS['version'], 'python': platform.python_version(),
        'made': time.strftime('%Y-%m-%dT%H:%M:%SZ', time.gmtime()),
        'units': 'times in M (total mass); strain r h / M with the nu pyseobnr gives it; h = sum h_lm -2Y_lm',
        'phases': 'psi = arg h_lm + m Phi at t_match, Phi the orbital phase of the dynamics (the vector from the '
                  'lighter body to the heavier); rel = arg h_lm - (m / 2) a22 + (m / 2) pi, a22 the (2,2)\'s phase at '
                  't_attach followed continuously from the start, in the turn where it stands within half a turn of '
                  'pi - 2 Phi there; lag = a22 + 2 Phi - pi at t_attach; t_match = t_attach, and t_attach - 10 M '
                  'for (5,5)',
        'grid': {'q': qs, 'chi1': spins, 'chi2': spins}, 'modes': [list(mode) for mode in MODES],
        'samples': SAMPLES, 'inspiral': INSPIRAL,
        'start_check': {'q': 3.0, 'chi1': 0.5, 'chi2': 0.3, 'moved': moved},
        'points': rows[:grid_count], 'checks': rows[grid_count:], 'seconds': time.time() - START
    }
    written = out + '.part'
    with open(written, 'w') as file:
        json.dump(shrink(table), file, separators=(',', ':'))
    os.replace(written, out)
    if os.path.exists(partial):
        os.remove(partial)
    stage(f'wrote {out}, {os.path.getsize(out) / 1e6:.2f} MB, in {time.time() - START:.0f} s')
    print(f'DONE {out}', flush=True)


if __name__ == '__main__':
    main()
