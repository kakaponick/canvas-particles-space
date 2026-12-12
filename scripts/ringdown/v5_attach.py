#!/usr/bin/env python3
"""
SEOBNRv5HM's own phase of each mode at its attachment, against the (2,2)'s, over a grid of mass ratios and
aligned spins, and how each changes as the attachment moves: the numbers the scene's merger ringing reads where
the paper gives no closed form (Pompili et al. 2023, arXiv:2303.18039: the merger-ringdown ansatz, eqs. 50-58,
starts each mode at the phase its EOB inspiral has at t_match, and for (3,2) and (4,3) that phase against (2,2)'s
and (3,3)'s also sets the spheroidal mode's amplitude, eqs. 73-84). The scene's tables are made from what it
writes by scripts/ringdown/v5_table.mjs.

Runs unattended on Linux with the internet from a clean Python 3.10 or newer: pip cannot install pyseobnr there
(it builds pygsl_lite from source, which wants GSL's headers and SWIG and fails under setuptools 84 and newer), so
the script fetches micromamba, makes an environment of conda-forge's prebuilt pyseobnr 0.3.7 in ./env and runs
again in it; downloads the qnm package's mode data; runs the model at every point of the grid and at the check
points, on every core; and writes one JSON table into the working directory, and every 500 points the points so
far beside it. A line per stage with its time, and last `DONE <path>`. The model's dynamics are solved to
convergence (densify; --stock runs them as the model does). The run of 10.12.2026 (E20) went on 15 workers of a
desktop's 16 threads, under WSL, in a folder of the Linux home (not /mnt/c), whole, at E19's check points
(--checks v5_checks.json): 158 minutes, 0.86 s a waveform (median); then the whole and moved runs of the 363 points
whose whole runs had stopped above the model's own end, again with WHOLE_STOP's rule; then the near table's heavier
spin 0.6625 (--chi1) and q 32.6 (--q), and its switch (--switch-only, 52 minutes on 15 workers; at q 32.6 and the
heavier's -0.945 by a script calling switch_of on 5). Since that night this machine's WSL holds 6 processors and 12
GB (the operator's .wslconfig: 15 workers took 19 GB and the desktop with them): --workers 5 at most, under 10 GB
a run; the run lowers its own priority to nice 19, and --workers leaves one core by default. Under WSL a run
lives only while a wsl.exe holds its session: it is a script running it in the foreground, started from Windows as
a hidden process (PowerShell: Start-Process wsl.exe -ArgumentList '-d','Ubuntu','--','bash','<script>' -WindowStyle
Hidden); one started by nohup from a `wsl -- bash -c` that returns dies with that call. Runs in parts are merged by
point (v5_table.mjs).

    python v5_attach.py [--out v5hm_attach.json] [--workers N] [--quick] [--skip-install] [--checks v5_checks.json]
                        [--extra N] [--q Q,...] [--chi1 C,...] [--chi2 C,...] [--no-checks] [--switch-only] [--stock]

The environment made by hand instead, and the script run in it:

    curl -Ls https://micro.mamba.pm/api/micromamba/linux-64/latest | tar -xj bin/micromamba
    bin/micromamba create -y -p ./env -c conda-forge python=3.11 pyseobnr=0.3.7
    ./env/bin/python v5_attach.py --skip-install

How the model attaches (SEOBNRv5HM._evaluate_model): it predicts t_attach = t_ISCO - NR_deltaT, t_ISCO where the
dynamics reach the remnant's ISCO and NR_deltaT its fit of the delay, which grows as nu^(-1/5). It looks for the
ISCO only in the fine dynamics, the last W = step_back = 250 M (less the 0.1 M of the fine grid's last step), so
where the plunge from the ISCO to the end of the dynamics, D, is longer, its t_ISCO is held at the fine dynamics'
start; and where the prediction overshoots the end it attaches at the end ("careful!"). Its distance before the
end is u = max(0, p), p = min(D, W) + NR_deltaT. (5,5) is matched 10 M earlier, and its NQC corrections are
solved at the prediction less 10 M, held to 10 M before the end where the prediction is more than 10 M past it:
where -10 <= p < 0 they stand b = p + 10 before the end while it is matched 10 M before it. The phases at the
attachment are smooth functions of q, the spins and u, but u has a kink at each change of the rule, which a cubic
in q and the spins alone rounds; so each point of the grid is run again at other places of the attachment, by
the model's own dTpeak, which moves its prediction earlier by itself:

  - u + 8 M and u - 8 M (u + 16 M where u < 8 M): each mode's phase as a quadratic in u about the point's own;
  - deep in the clip (p = -15): (5,5) at u = 0, matched and corrected 10 M before the end (where p >= 0, its own
    phase at u = 0, which the quadratic would reach only by extrapolating);
  - in (5,5)'s strip, its corrections b = 0.5 M and 5 M before the end: its phase, amplitude and slope there.
These runs take the whole dynamics (r_stop = -1, the model's own where its delay is negative): where NR_deltaT > 0
the model stops them at 0.98 of the ISCO's radius, which a later attachment would overshoot, and every u is taken
from the end of the whole dynamics, the orbital frequency's peak, or the integrator's stop at r = 1.4 (WHOLE_STOP)
where they reach that first; where the model's own stop lies below 1.4 its dynamics are whole already.

What it writes, for each point (q = m1 / m2 >= 1, chi1 and chi2 the z spins of the heavier and the lighter):
  - t_attach, the model's attachment time (the peak of |h22|), and the orbital phase Phi of its dynamics there
    and 10 M before (where (5,5) attaches): Phi is the angle of the vector from the lighter body to the
    heavier, and the modes of a circular inspiral go as e^{-i m Phi};
  - lag: how far the (2,2)'s phase at t_attach has fallen from pi - 2 Phi, followed continuously from the
    waveform's start, where it is near 0;
  - for each mode at its t_match, from the inspiral modes with their NQC corrections on the fine dynamics, as
    compute_IMR_modes reads them (a spline over five samples either side): |h_lm|, its time derivative, the
    phase of h_lm and its time derivative (the frequency); psi = phase + m Phi wrapped to (-pi, pi]; and rel,
    its phase in the frame turned with the (2,2)'s axis, in which (2,2) stands at pi at t_attach and the end of
    its axis that was the heavier body's while the orbit led the wave stays the heavier's: rel = phase - (m / 2)
    a22 + (m / 2) pi, wrapped, a22 the (2,2)'s phase at t_attach followed continuously from the start; the strain
    in pyseobnr's units, r h / M with the nu it carries;
  - at the check points, the model's whole modes h_lm at some times from t_attach (the samples nearest, their
    exact times), for holding the scene's merger-ringdown against the model itself between the grid's points;
  - the remnant's mass and spin the model uses (UIB2016 and HBR2016);
  - how the model found its attachment (branch): t_ISCO, the attachment its fit of the delay predicts, whether
    that overshot the end of its dynamics and the end was taken instead, the end itself, the fine dynamics'
    start, and when the whole dynamics reach the ISCO's radius (D_ext, the plunge, extended past 0 by the
    radial speed at the end where they never do);
  - at the grid's points, the other attachments above (`moved`), each its kind, its dTpeak, its u and p, and each
    mode's rel, |h_lm| and its slope;
  - at the near table's points (`switch`, switch_of): where the dynamics would end by each of the stops that end
    them there (the orbital frequency's peak, the radial momentum's least, the least radius), from runs with the
    other stops held off. Where the ISCO is never reached the model attaches from the end, and the end passes from
    one stop to another as q and the spins change (q some 47 with the heavier near 0.998), so every phase jumps or
    bends there; the scene reads which stop ends the dynamics, and each point's phases at that stop's end, through
    these;
  - `tables`: the grids of the two tables, the heavier's spins of each.
Times are in M, the total mass. E20's switch (10.12.2026): --chi1 0.6625 for the near table's new spin, then
--switch-only, both under WSL as above.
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
# The main table's grid, to the first q past NEAR_FROM: q denser where the odd modes rise from 0 and the phases
# turn fastest, the spins denser towards 1, where the plunge lengthens and the phases against (2,2) turn by up to
# a radian between 0.75 and 0.99
GRID_Q = [1.0, 1.25, 1.5, 2.0, 2.5, 3.0, 4.0, 5.0, 6.5, 8.0, 10.0, 13.0, 19.0, 30.0, 41.6]
GRID_SPIN = [-0.998, -0.99, -0.9, -0.75, -0.5, -0.25, 0.0, 0.2, 0.4, 0.55, 0.7, 0.8, 0.87, 0.92, 0.95, 0.97, 0.98,
             0.99, 0.998]
# The heavier's spin, on twice as many points: the phases turn with it most (the run of 09.12.2026 on the grid
# above: halving its steps alone moved (3,3)'s strain at the peak from 0.020 to 0.061 of (2,2)'s and (4,3)'s
# phase by 0.50 rad, the lighter's alone by 0.020 and 0.05), so each step of GRID_SPIN is halved for it
GRID_CHI1 = sorted(set(GRID_SPIN + [round((a + b) / 2, 4) for a, b in zip(GRID_SPIN, GRID_SPIN[1:])]))
# Less where the phases turn slowly, against the orbit, for the bytes the near table's switch and its two nodes
# below take: E20's trials of 10.12.2026 (v5_table.mjs --drop) read the points of the heavier's -0.994, -0.99,
# -0.945, -0.825, -0.625 and -0.375 back within 0.053 rad from the main table without them, and of -0.994, -0.99 and
# -0.825 within 0.040 from the near one. Not the near table's -0.945: without it the attachment's place misses the
# model's by 0.169 M at q 42.2, -0.95, -0.84, where the plunge bends with the heavier's spin; and one more between
# 0.625 and 0.7, where (4,3) turns by 1.0 rad as the attachment moves 11 M at q some 180 (0.085 rad missed at q 179.5
# without it)
MAIN_CHI1 = [chi for chi in GRID_CHI1 if chi not in (-0.994, -0.99, -0.945, -0.825, -0.625, -0.375)]
# The near table's, from NEAR_FROM to the scene's reach (a second hole's Size runs to 1100 main hole radii):
# even steps of 0.164 in ln q, the heavier's spins of the main table and seven of the lighter's, whose phases turn
# little where it holds a thirtieth of the mass or less (E19's trials of 10.12.2026: reading the near table on
# 7, 10 and 19 of them moved no mode's largest miss at the check points by more than 0.02 rad); and q 32.6, where
# the radial momentum's least passes the orbital frequency's peak at moderate spins (q some 32 at 0.3, 0.55) and the
# plunge to the peak, run on past the least, bends (62.12, 61.27, 61.89 and 62.77 M at q 30, 32, 33.5 and 35.3):
# without it the attachment's place misses the model's by 0.121 M at q 37.4, 0.30, 0.50
NEAR_FROM = 30.0
GRID_NEAR_Q = [30.0, 32.6, 35.3, 41.6, 49.0, 57.7, 68.0, 80.1, 94.4, 111.2, 130.9, 154.2, 181.7, 214.0, 252.0, 296.9,
               349.7, 411.9, 485.2, 571.5, 673.1, 792.8, 933.9, 1100.0]
NEAR_SPIN = [-0.998, -0.75, 0.0, 0.55, 0.87, 0.97, 0.998]
NEAR_CHI1 = sorted([chi for chi in GRID_CHI1 if chi not in (-0.994, -0.99, -0.825)] + [0.6625])
QUICK_Q = [1.0, 3.0, 400.0, 700.0]
QUICK_SPIN = [-0.5, 0.0, 0.8]
# Check points of the main run's kind, drawn once from a fixed seed, where no file of them is given: q from 1 to
# 1100 evenly in log q, the spins evenly over the grid's; then one more inside each step of the grid that holds
# none of them
CHECKS = 300
QUICK_CHECKS = 3
CHECK_SEED = 20261209
# The other places of the attachment each point of the grid is run at (above): a step of u, in M; the clip's
# depth; (5,5)'s corrections in its strip, b before the end
STEP = 8.0
DEEP = -15.0
STRIP = [0.5, 5.0]
# Times after t_attach at which the whole modes are sampled at the check points, in M
SAMPLES = [-10.0, 0.0, 5.0, 10.0, 15.0, 20.0, 30.0, 40.0, 50.0]
# The inspiral before the attachment, in M, from which the starting frequency follows
INSPIRAL = 4000.0
# Seconds one point may take before it is given up
POINT_LIMIT = 300
# Where the dynamics stop when handed r_stop < 0 (compute_dynamics_opt)
WHOLE_STOP = 1.4
# The dynamics solved to convergence (densify): the integrator's longest step over the fine dynamics, in M, and over
# their last END_SPAN M, where the stop conditions are met at a step (E20's runs of 10.12.2026: against steps of
# 0.005 M throughout, every mode's phase within 0.0007 rad and the attachment's place within 0.004 M at 60 points
# over the range, for 2.4 times the model's own time a point)
DENSE_STEP = 0.1
END_STEP = 0.005
END_SPAN = 5.0
# The stops of the model's dynamics (compute_dynamics_opt's breaks, by the test before each), the name each is
# recorded by: the orbital frequency's peak, the radial momentum's least (dp_r/dt > 0), the radius turning out, the
# least radius, the circular frequency past 1
STOPS = {'if omega < omega_previous:': 'omega', 'if dprdt > 0:': 'pr', 'if drdt > 0:': 'rdot', 'if r <= r_stop:': 'r',
         'if omega_circ > 1:': 'circ', 'print("break status", status)': 'error'}
# How far before the frequency's peak the radial momentum's slope is read for the switch (switch_of), in M
SWITCH_SPAN = 15.0
# How far past the model's own end a run with stops held off goes, in M, and how many steps it takes at most: the
# frequency's peak comes up to 10.6 M after the radial momentum's least (q 1100, 0.998, 0.998), and with both held
# off the integrator can creep on at r 1.78 for minutes, never reaching the least radius (q 30, 0.3, 0.55; E20's runs
# of 10.12.2026)
HOLD_REACH = 20.0
HOLD_STEPS = 20000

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
# Whether the dynamics run whole (r_stop = -1) in the next run
WHOLE = {'on': False}
# The radius from which the dense pass takes END_STEP, set for each run, and the stop that ended its last run
# (densify)
DENSE = {'r': 0.0, 'stop': None, 'until': math.inf, 'steps': math.inf}
# The stops held off in the next run (switch_of)
HOLD = {'omega': False, 'pr': False, 'r': False}
# The last run's model (point)
LAST = {}


def densify ():
    """The model's dynamics solved to convergence in place of its own (SEOBNRv5HM's compute_dynamics_opt, pyseobnr
    0.3.7), as the model's equations give them: the model splines its fine dynamics through the steps of its
    adaptive integrator (RK8PD at rtol 1e-11), several M long, and solves the NQC corrections of its frequency from
    their second derivatives, by a system whose condition reaches 1e4: (5,5)'s NQC phase at t_match, some -24 rad at
    q 15.65, 0.968, -0.479, then moves by up to 0.39 rad for 0.001 of a spin as the steps fall elsewhere, and (4,3)'s
    by 0.02 (E20's runs of 10.12.2026; the spline that reads the modes, over 10 samples or 80, moved nothing). Its
    fine grid is laid from the start by np.arange, so its last sample, the end of the dynamics where the model
    attaches when the ISCO is never reached, stands 0 or 0.1 M before the frequency's peak by the rounding of the
    grid's length; and a stop condition met at a step ends the dynamics where that step falls. So: the dynamics run
    as the model runs them, then again from the raw state where its fine dynamics begin, the step held to
    DENSE_STEP and, over their last END_SPAN M (from the radius the first run had there), to END_STEP; the peak of
    the frequency is the root of the splined frequency's derivative within the last two steps (the model seeks the
    first local least of its size over the whole stretch, which through dense steps finds its ripples first); and
    the fine grid of 0.1 M is laid back from the end of the dynamics, as many samples as the model's own."""
    import inspect
    import numpy as np
    from scipy.interpolate import CubicSpline
    from scipy.optimize import brentq
    import pyseobnr.eob.dynamics.integrate_ode as integrate
    import pyseobnr.models.SEOBNRv5HM as v5

    def aligned (dyn_fine, dt=0.1, peak_omega=None, step_back=250.0):
        end = peak_omega if peak_omega else dyn_fine[-1, 0]
        first = max(end - step_back, dyn_fine[0, 0]) if peak_omega else dyn_fine[0, 0]
        count = max(2, int(np.ceil((end - first) / dt - 1e-9)))
        t_new = end - dt * np.arange(count - 1, -1, -1)
        return np.c_[t_new, CubicSpline(dyn_fine[:, 0], dyn_fine[:, 1:])(t_new)]

    def peak_of (slope, left, right):
        if slope(left) > 0 > slope(right):
            return brentq(lambda t: float(slope(t)), left, right, xtol=1e-12)
        grid = np.linspace(left, right, max(3, int((right - left) / 1e-4)))
        return float(grid[np.argmax(slope.antiderivative()(grid))])

    source = inspect.getsource(integrate.compute_dynamics_opt).replace('def compute_dynamics_opt(', 'def dense_dynamics(', 1)
    lines = source.split('\n')
    for index in range(len(lines) - 1, -1, -1):
        if lines[index].strip() != 'break':
            continue
        test = next(lines[at].strip() for at in range(index - 1, -1, -1) if not lines[at].strip().endswith('= True'))
        if test not in STOPS:
            raise RuntimeError(f'compute_dynamics_opt is not pyseobnr 0.3.7\'s: a break after {test!r}')
        indent = lines[index][:len(lines[index]) - len(lines[index].lstrip())]
        lines.insert(index, f'{indent}DENSE["stop"] = {STOPS[test]!r}')
    source = '\n'.join(lines)
    for old, new in (
        ('            if omega < omega_previous:\n', '            if omega < omega_previous and not HOLD["omega"]:\n'),
        ('            if dprdt > 0:\n', '            if dprdt > 0 and not HOLD["pr"]:\n'),
        ('            if r <= r_stop:\n', '            if r <= r_stop and not HOLD["r"]:\n'),
        ('        status, t, h, y = e.apply(c, s, sys, t, t1, h, y)\n',
         '        status, t, h, y = e.apply(c, s, sys, t, t1, h, y)\n'
         '        h = min(h, max_step if y[0] > DENSE["r"] else DENSE["end"])\n'
         '        if t > DENSE["until"] or len(ts) > DENSE["steps"]:\n'
         '            DENSE["stop"] = "reach"\n'
         '            break\n'),
        ('        left = dyn_fine[0, 0]\n', '        left = dyn_fine[-3, 0]\n'),
        ('        t_peak = iterative_refinement(intrp.derivative(), [left, right])\n',
         '        t_peak = peak_of(intrp.derivative(), left, right)\n')):
        if source.count(old) != 1:
            raise RuntimeError(f'compute_dynamics_opt is not pyseobnr 0.3.7\'s: no single {old.strip()!r}')
        source = source.replace(old, new)
    space = dict(integrate.__dict__, DENSE=DENSE, HOLD=HOLD, peak_of=peak_of, interpolate_dynamics=aligned)
    exec(compile(source, integrate.__file__, 'exec'), space)
    dense = space['dense_dynamics']
    stock = v5.compute_dynamics_opt
    DENSE['end'] = END_STEP

    def converged (omega0, H, RR, chi_1, chi_2, m_1, m_2, **kwargs):
        coarse, fine = stock(omega0, H, RR, chi_1, chi_2, m_1, m_2, **kwargs)
        DENSE['r'] = float(np.interp(fine[-1, 0] - END_SPAN, fine[:, 0], fine[:, 1]))
        t0 = float(coarse[-1, 0])
        again = dict(kwargs, y_init=np.array(coarse[-1, 1:5]), max_step=DENSE_STEP)
        DENSE['stop'] = 'end'
        # With stops held off, no further than HOLD_REACH past the model's own end (switch_of)
        DENSE['until'] = float(fine[-1, 0]) - t0 + HOLD_REACH if any(HOLD.values()) else math.inf
        DENSE['steps'] = HOLD_STEPS if any(HOLD.values()) else math.inf
        coarse2, fine2 = dense(omega0, H, RR, chi_1, chi_2, m_1, m_2, **again)
        coarse2 = coarse2.copy()
        fine2 = fine2.copy()
        coarse2[:, 0] += t0
        fine2[:, 0] += t0
        return np.vstack((coarse, coarse2[1:])), fine2

    v5.compute_dynamics_opt = converged


def setup (stock=False):
    """Imports pyseobnr, puts in the dynamics solved to convergence unless `stock` (densify), and wraps
    compute_IMR_modes where the v5HM model calls it, to keep its arguments, and the dynamics' integrators, to run
    them whole when WHOLE asks."""
    import numpy as np
    from scipy.interpolate import InterpolatedUnivariateSpline
    import pyseobnr
    import pyseobnr.models.SEOBNRv5HM as v5
    from pyseobnr.generate_waveform import generate_modes_opt
    from pyseobnr.eob.waveform import compute_hlms

    if not stock:
        densify()
    original = v5.compute_IMR_modes

    def keep (*args, **kwargs):
        result = original(*args, **kwargs)
        CAPTURED.clear()
        CAPTURED.update(args=args, kwargs=kwargs, result=result)
        return result

    v5.compute_IMR_modes = keep
    for name in ('compute_dynamics_opt', 'compute_combined_dynamics', 'compute_combined_dynamics_fast'):
        integrate = getattr(v5, name)

        def whole (*args, _integrate=integrate, **kwargs):
            # The integrator stops at WHOLE_STOP where it is handed r_stop < 0, so a model's own stop below it (0.98
            # of the ISCO's radius round a remnant spinning faster than 0.97) is already whole: there a run handed -1
            # ended up to 0.9 M before the model's own, attached by another end, and its (4,3) parted from the
            # point's by 0.17 rad at q 49 (E20's runs of 10.12.2026)
            if WHOLE['on'] and not 0 < (kwargs.get('r_stop') or -1) < WHOLE_STOP:
                kwargs['r_stop'] = -1
            return _integrate(*args, **kwargs)

        setattr(v5, name, whole)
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


def crossing (times, radii, radius):
    """The time the whole dynamics (coarse and fine) first reach `radius`, by a cubic spline of r over the samples
    either side, or nan where they never do (the remnant's ISCO inside the dynamics' last r)."""
    np = TOOLS['np']
    below = np.nonzero(radii <= radius)[0]
    if not len(below) or below[0] == 0:
        return float('nan')
    index = int(below[0])
    left = max(0, index - 4)
    right = min(len(times), index + 4)
    spline = TOOLS['spline'](times[left:right], radii[left:right] - radius)
    roots = [float(t) for t in spline.roots() if times[index - 1] <= t <= times[index]]
    return roots[0] if roots else float(np.interp(0.0, (radii[index] - radius, radii[index - 1] - radius),
                                                  (times[index], times[index - 1])))


def point (q, chi1, chi2, samples, shift=0.0, whole=False):
    """The model at one point, its prediction of the attachment moved `shift` M earlier (dTpeak), its dynamics
    whole if `whole`."""
    np = TOOLS['np']
    began = time.time()
    m1 = q / (1 + q)
    m2 = 1 / (1 + q)
    settings = {'return_modes': MODES}
    if shift:
        settings['dTpeak'] = shift
    w0 = omega_start(q)
    WHOLE['on'] = whole
    try:
        _, _, model = TOOLS['generate'](q, chi1, chi2, w0, settings=settings, debug=True)
        LAST['model'] = model
    finally:
        WHOLE['on'] = False
    args = CAPTURED['args']
    t_new, t_fine, fine, t_attach = args[0], args[2], args[3], float(args[8])
    _, whole_modes = CAPTURED['result']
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
    count = len(whole_modes[(2, 2)])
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
    a22_series = np.unwrap(np.angle(whole_modes[(2, 2)][:upto]))
    phi0 = float(np.interp(t_whole[0], times, phases))
    a22_series -= 2 * math.pi * round((a22_series[0] + 2 * phi0 - math.pi) / (2 * math.pi))
    a22_near = float(np.interp(t_attach, t_whole[:upto], a22_series))
    phase22 = attach['2,2']['phase']
    a22 = phase22 + 2 * math.pi * round((a22_near - phase22) / (2 * math.pi))
    lag = a22 + 2 * orbit['phi'] - math.pi
    for (l, m) in MODES:
        entry = attach[f'{l},{m}']
        entry['rel'] = wrap(entry['phase'] - m / 2 * a22 + m / 2 * math.pi)
    # The plunge from the ISCO's radius to the end of the dynamics; where they never reach it, the radius they
    # still lack at the end over their radial speed there, below 0
    r_isco = float(getattr(model, 'r_ISCO', float('nan')))
    t_end = float(dynamics[-1, 0])
    t_cross = crossing(times, dynamics[first, 1], r_isco)
    tail = slice(max(0, len(t_fine) - 8), len(t_fine))
    r_dot = float(TOOLS['spline'](t_fine[tail], model.dynamics[-len(t_fine):, 1][tail]).derivative()(t_end))
    plunge = t_end - t_cross if t_cross == t_cross else (r_isco - float(dynamics[-1, 1])) / -r_dot
    row = {
        'q': q, 'chi1': chi1, 'chi2': chi2, 'ok': True, 'seconds': time.time() - began, 'omega_start': w0,
        't_attach': t_attach,
        'peak_after_attach': float(t_whole[int(np.argmax(np.abs(whole_modes[(2, 2)])))] - t_attach),
        'lag': lag, 'final_mass': float(TOOLS['final_mass'](m1, m2, chi1, chi2)),
        'final_spin': float(TOOLS['final_spin'](m1, m2, chi1, chi2, version='M3J4')),
        'orbit': orbit, 'attach': attach,
        # How the model found its attachment (SEOBNRv5HM._evaluate_model): t_ISCO where r = r_ISCO of the
        # remnant, the attachment it predicts from it (t_ISCO - NR_deltaT, with dTpeak), whether that overshot
        # the dynamics' end and the end was taken instead (clipped), and the end itself: its time, r and orbital
        # frequency, and the most that frequency reached; the fine dynamics' start; the plunge D_ext
        'branch': {
            'clipped': bool(getattr(model, 'attachment_check', 0.0)),
            't_predicted': float(getattr(model, 't_attach_predicted', float('nan'))),
            't_ISCO': float(getattr(model, 't_ISCO', float('nan'))),
            'r_ISCO': r_isco,
            'NR_deltaT': float(getattr(model, 'NR_deltaT', float('nan'))) - shift,
            'dTpeak': shift, 'whole': whole,
            't_end': t_end, 'r_end': float(dynamics[-1, 1]), 'omega_end': float(dynamics[-1, -2]),
            'omega_most': float(np.max(dynamics[:, -2])), 'r_dot_end': r_dot,
            't_fine': float(t_fine[0]), 't_cross': t_cross, 'D_ext': plunge, 'stop': DENSE['stop']
        }
    }
    if samples:
        ringdown = {}
        for (l, m) in MODES:
            rows = []
            for after in SAMPLES:
                index = int(round((t_attach + after - t_new[0]) / dt))
                if 0 <= index < count:
                    value = complex(whole_modes[(l, m)][index])
                    rows.append([float(t_whole[index] - t_attach), value.real, value.imag])
            ringdown[f'{l},{m}'] = rows
        row['ringdown'] = ringdown
    return row


def guarded (job):
    """One point, its failure kept as a row, and given up after POINT_LIMIT seconds (Linux's alarm)."""
    q, chi1, chi2, samples = job[:4]
    shift, whole = (job[4], job[5]) if len(job) > 4 else (0.0, False)
    alarm = hasattr(__import__('signal'), 'SIGALRM')
    if alarm:
        import signal

        def give_up (signum, frame):
            raise TimeoutError(f'over {POINT_LIMIT} s')

        signal.signal(signal.SIGALRM, give_up)
        signal.alarm(POINT_LIMIT)
    try:
        return point(q, chi1, chi2, samples, shift, whole)
    except Exception as error:  # noqa: BLE001 - a point that fails is a row of the table, not the end of the run
        return {'q': q, 'chi1': chi1, 'chi2': chi2, 'ok': False, 'shift': shift, 'error': f'{type(error).__name__}: {error}'}
    finally:
        if alarm:
            signal.alarm(0)


def held (job, hold):
    """One point's run in the table's frame (whole), the stops `hold` names held off."""
    for name in HOLD:
        HOLD[name] = name in hold
    try:
        return guarded((*job, False, 0.0, True))
    finally:
        for name in HOLD:
            HOLD[name] = False


def switch_of (job):
    """Where a point's dynamics would end by each of the stops that end them at the near table's points, against the
    orbital frequency's peak t_omega, in M: SEOBNRv5HM ends them at the first of the frequency's peak, the radial
    momentum's least (the first dp_r/dt > 0) and the least radius, and where the ISCO is never reached it attaches
    from that end, so where the first changes every mode's phase jumps or bends with it (E20). Each read from the
    model's dynamics with the other stops held off: the frame's own run (whole, as the table counts u), the frequency's
    peak with the other two held off, the least radius with the frequency's peak and the radial momentum held off,
    and the radial momentum likewise. Returns the frame's stop; e = t_omega - its end; c_r, the least radius's time
    from t_omega; g, the most dp_r/dt reaches over the SWITCH_SPAN M before t_omega, above 0 where the radial momentum's
    least comes first; c_p, that least's time from t_omega where g > 0, and where g <= 0, the time of dp_r/dt's last
    local most before t_omega, where its least first appears as g passes 0 (the q 46.8 of E20's runs), or else its
    least after t_omega; None where a run does not end so; and dp_r/dt as a parabola about its top, t_b, g_b and K
    (below), which the scene reads the least through."""
    import numpy as np
    from scipy.interpolate import CubicSpline
    from scipy.optimize import brentq
    q, chi1, chi2 = job
    out = {'q': q, 'chi1': chi1, 'chi2': chi2, 'ok': False}
    frame = held(job, ())
    peak = held(job, ('pr', 'r'))
    if not (frame['ok'] and peak['ok']) or peak['branch']['stop'] != 'omega':
        out['error'] = frame.get('error') or peak.get('error') or f'the frequency\'s peak run ended by {peak["branch"]["stop"]}'
        return out
    t_omega = peak['branch']['t_end']
    dynamics = LAST['model'].dynamics
    times, first = np.unique(dynamics[:, 0], return_index=True)
    near = times > t_omega - SWITCH_SPAN - 5
    slope = CubicSpline(times[near], dynamics[first, 3][near]).derivative()
    grid = np.arange(t_omega - SWITCH_SPAN, t_omega + 1e-9, 0.01)
    values = slope(grid)
    g = float(values.max())
    c_p = None
    if g > 0:
        at = int(np.argmax(values > 0))
        c_p = brentq(lambda t: float(slope(t)), grid[at - 1], grid[at], xtol=1e-10) - t_omega if at > 0 else 0.0
    else:
        inner = [i for i in range(1, len(values) - 1) if values[i - 1] < values[i] >= values[i + 1]]
        if inner:
            c_p = float(grid[inner[-1]]) - t_omega
        else:
            late = held(job, ('omega', 'r'))
            if late['ok'] and late['branch']['stop'] == 'pr':
                c_p = late['branch']['t_end'] - t_omega
    least = held(job, ('omega', 'pr'))
    c_r = least['branch']['t_end'] - t_omega if least['ok'] and least['branch']['stop'] == 'r' else None
    e = t_omega - frame['branch']['t_end']
    if g > 0 and frame['branch']['stop'] == 'pr':
        c_p = -e
    # dp_r/dt = F as a parabola about its top, F ~ g_b - (t - t_b)^2 / K^2, whose first root is the radial momentum's
    # least, t_b - sqrt(g_b) K. Where the least appears at a local most of F, or on its flat rise to the peak, as it
    # rises through 0 (a tangency, q 46.8, 0.9956, -0.227), it moves as a root of g_b, which no cubic follows, while
    # t_b, g_b and K stay smooth: the scene reads it so (merger_attach.ts, leastOf). Where it comes in through t_omega,
    # F rising on steeply through the peak (q 44.5, 0.471, 0.38), K is undefined on the far side (F convex at the
    # peak) and the scene reads c_p itself. The top: the first local most of F after the least where it comes
    # (t_omega where F rises on to it), else the last before t_omega (else F's most over the span); K from the least
    # where it comes, so that the root is the model's own, else from F's curvature at the top
    inner = [i for i in range(1, len(values) - 1) if values[i - 1] < values[i] >= values[i + 1]]
    if g > 0:
        after = [i for i in inner if grid[i] - t_omega > c_p]
        at = after[0] if after else len(values) - 1
    else:
        at = inner[-1] if inner else int(np.argmax(values))
    curve = slope.derivative()
    t_b = float(grid[at])
    if 0 < at < len(values) - 1 and curve(grid[at - 1]) > 0 > curve(grid[at + 1]):
        t_b = brentq(lambda t: float(curve(t)), grid[at - 1], grid[at + 1], xtol=1e-10)
    g_b = float(slope(t_b))
    if g > 0:
        K = (t_b - t_omega - c_p) / math.sqrt(g_b) if g_b > 0 else None
    else:
        k = -float(curve.derivative()(t_b)) / 2
        K = 1 / math.sqrt(k) if k > 0 else None
    out.update(ok=True, frame=frame['branch']['stop'], e=e, g=g, c_p=c_p, c_r=c_r, t_b=t_b - t_omega, g_b=g_b, K=K)
    return out


def predicted (row):
    """p: how far before the end of the dynamics the model's prediction of the attachment stands."""
    return row['branch']['t_end'] - row['branch']['t_predicted']


def moves (row):
    """The other attachments a point of the grid is run at, from its run with the whole dynamics: (kind, dTpeak)."""
    p = predicted(row)
    u = max(0.0, p)
    down = u - STEP if u >= STEP else u + 2 * STEP
    # dTpeak moves the prediction earlier by itself: p' = p + dTpeak
    return ([('up', u + STEP - p), ('down', down - p), ('deep', DEEP - p)] +
            [(f'strip{b:g}', b - 10 - p) for b in STRIP])


def moved (row, kind):
    """What the laws and the tables keep of a moved run: where it attached, and each mode there."""
    if not row['ok']:
        return {'kind': kind, 'ok': False, 'error': row['error']}
    b = row['branch']
    return {'kind': kind, 'ok': True, 'dTpeak': b['dTpeak'], 'u': b['t_end'] - row['t_attach'], 'p': predicted(row),
            't_end': b['t_end'], 'D_ext': b['D_ext'],
            'modes': {key: [value['rel'], value['amp'], value['damp']] for key, value in row['attach'].items()}}


def shrink (value):
    """Floats to ten significant digits, for a table a third the size; nan as null, which JSON has."""
    if isinstance(value, float):
        return float(f'{value:.10g}') if value == value else None
    if isinstance(value, dict):
        return {key: shrink(item) for key, item in value.items()}
    if isinstance(value, (list, tuple)):
        return [shrink(item) for item in value]
    return value


def checks (count, qs, chi1s, chi2s):
    """Points between the grid's, the same every run: `count` drawn evenly, then one inside each step of the
    grid's q, chi1 or chi2 that none of them is in."""
    draw = random.Random(CHECK_SEED)
    log_q = lambda low, high: round(math.exp(draw.uniform(math.log(low), math.log(high))), 4)
    spin = lambda low, high: round(draw.uniform(low, high), 4)
    points = []
    for _ in range(count):
        q = log_q(qs[0], qs[-1])
        points.append((q, spin(chi1s[0], chi1s[-1]), spin(chi2s[0], chi2s[-1])))
    for axis, nodes in ((0, qs), (1, chi1s), (2, chi2s)):
        for low, high in zip(nodes, nodes[1:]):
            if any(low < point[axis] < high for point in points):
                continue
            point = [log_q(qs[0], qs[-1]), spin(chi1s[0], chi1s[-1]), spin(chi2s[0], chi2s[-1])]
            point[axis] = log_q(low, high) if axis == 0 else spin(low, high)
            # Rounding may land it on a node: then the middle of the step
            if not low < point[axis] < high:
                point[axis] = round(math.sqrt(low * high), 4) if axis == 0 else round((low + high) / 2, 6)
            points.append(tuple(point))
    return points


def main ():
    parser = argparse.ArgumentParser(description='SEOBNRv5HM attachment phases over a grid')
    parser.add_argument('--out', default='v5hm_attach.json')
    # One core left to the machine: 15 workers of a desktop's 16 threads took 19 GB and the desktop with them (E20)
    parser.add_argument('--workers', type=int, default=max(1, (os.cpu_count() or 2) - 1))
    parser.add_argument('--quick', action='store_true', help='a grid of 36 points and 3 check points, to try the run')
    parser.add_argument('--checks', help='a v5_checks.json whose points to check at, in its order, instead of drawing them')
    parser.add_argument('--extra', type=int, default=0, help='this many more check points, drawn from another seed')
    parser.add_argument('--q', help='the grid\'s q, comma-separated, in place of GRID_Q')
    parser.add_argument('--chi1', help='the grid\'s heavier spins, comma-separated, in place of MAIN_CHI1')
    parser.add_argument('--chi2', help='the grid\'s lighter spins, comma-separated, in place of GRID_SPIN')
    parser.add_argument('--switch-only', action='store_true', help='the near table\'s switch alone (switch_of)')
    parser.add_argument('--no-checks', action='store_true', help='the grid alone')
    parser.add_argument('--stock', action='store_true', help='the dynamics as the model solves them, not to convergence')
    parser.add_argument('--skip-install', action='store_true')
    argv = sys.argv[1:]
    if argv[:1] == ['--']:
        argv = argv[1:]
    options = parser.parse_args(argv)
    # At the lowest priority, so the machine stays usable while the model runs on every core but one
    if hasattr(os, 'nice'):
        os.nice(19 - os.nice(0))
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

    setup(options.stock)
    stage(f'pyseobnr {TOOLS["version"]} imported, compute_IMR_modes and the integrators wrapped')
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
        moved_by = max(abs(wrap(longer['attach'][key]['rel'] - first['attach'][key]['rel'])) for key in first['attach'])
        stage(f'from twice as long an inspiral the phases against (2,2) move {moved_by:.2e} rad at most, '
              f'the lag {longer["lag"] - first["lag"]:+.2e}, in {longer["seconds"]:.2f} s')
    else:
        moved_by = None
        stage(f'the longer inspiral failed: {longer["error"]}')

    qs = QUICK_Q if options.quick else [float(x) for x in options.q.split(',')] if options.q else GRID_Q
    chi1s = QUICK_SPIN if options.quick else [float(x) for x in options.chi1.split(',')] if options.chi1 else MAIN_CHI1
    chi2s = QUICK_SPIN if options.quick else [float(x) for x in options.chi2.split(',')] if options.chi2 else GRID_SPIN
    grid = [(q, chi1, chi2, False) for q in qs for chi1 in chi1s for chi2 in chi2s]
    near = {}
    if not (options.quick or options.q or options.chi1 or options.chi2):
        # The near table's points the main grid has not
        have = set(grid)
        grid += [job for job in ((q, chi1, chi2, False) for q in GRID_NEAR_Q for chi1 in NEAR_CHI1 for chi2 in NEAR_SPIN) if job not in have]
        near = {'q': GRID_NEAR_Q, 'chi1': NEAR_CHI1, 'chi2': NEAR_SPIN}
    if options.checks:
        with open(options.checks) as file:
            extra = [(point['q'], point['chi1'], point['chi2']) for point in json.load(file)['checks']]
    else:
        reach = sorted(set(qs + near.get('q', [])))
        extra = checks(QUICK_CHECKS if options.quick else CHECKS, reach, chi1s, chi2s)
    if options.extra:
        draw = random.Random(CHECK_SEED + 19)
        extra += [(round(math.exp(draw.uniform(0, math.log(max(qs + near.get('q', []))))), 4), round(draw.uniform(chi1s[0], chi1s[-1]), 4),
                   round(draw.uniform(chi2s[0], chi2s[-1]), 4)) for _ in range(options.extra)]
    check_jobs = [] if options.no_checks else [(q, chi1, chi2, True) for (q, chi1, chi2) in extra]
    if options.switch_only:
        grid = []
        check_jobs = []
    stage(f'{len(grid)} points of the grid and {len(check_jobs)} check points on {options.workers} workers')
    partial = out.replace('.json', '') + '.partial.json'
    began = time.time()

    pool = None
    if options.workers > 1:
        import multiprocessing
        pool = multiprocessing.get_context('fork').Pool(options.workers)

    def run (jobs, what, work=guarded):
        rows = []
        mapped = pool.imap(work, jobs, chunksize=2) if pool else (work(job) for job in jobs)
        for row in mapped:
            rows.append(row)
            if len(rows) % 1000 == 0 or len(rows) == len(jobs):
                left = (time.time() - began) / len(rows) * (len(jobs) - len(rows))
                stage(f'{what}: {len(rows)} of {len(jobs)}, some {left:.0f} s left at this pace')
            if len(rows) % 500 == 0 and len(rows) < len(jobs):
                with open(partial + '.part', 'w') as file:
                    json.dump(shrink({'model': 'SEOBNRv5HM', 'partial': what, 'points': rows}), file, separators=(',', ':'))
                os.replace(partial + '.part', partial)
        return rows

    points = run(grid, 'the grid')
    check_rows = run(check_jobs, 'the check points')
    # Each point of the grid with the whole dynamics: where the model's delay is negative its own run is that; where
    # it is positive the model stops the dynamics at 0.98 of the ISCO's radius, and a run with them whole attaches
    # at the same time of the same orbit
    began = time.time()
    short = [index for index, row in enumerate(points) if row['ok'] and row['branch']['NR_deltaT'] > 0]
    wholes = dict(zip(short, run([(points[i]['q'], points[i]['chi1'], points[i]['chi2'], False, 0.0, True) for i in short],
                                 'the grid\'s points with a positive delay, their dynamics whole')))
    base = [wholes.get(index, row) for index, row in enumerate(points)]
    began = time.time()
    jobs = []
    owners = []
    for index, row in enumerate(base):
        if not row['ok']:
            continue
        for kind, shift in moves(row):
            jobs.append((row['q'], row['chi1'], row['chi2'], False, shift, True))
            owners.append((index, kind))
    others = run(jobs, 'the grid\'s points attached elsewhere')
    # The near table's switch, at every point of its grid (switch_of), where the run makes that grid or is asked for
    # the switch alone
    began = time.time()
    switch_jobs = [(q, chi1, chi2) for q in GRID_NEAR_Q for chi1 in NEAR_CHI1 for chi2 in NEAR_SPIN] if near or options.switch_only else []
    switch = run(switch_jobs, 'the near table\'s switch', switch_of)
    if pool:
        pool.close()
        pool.join()
    for index, row in enumerate(points):
        row['moved'] = []
        if index in wholes:
            row['moved'].append(moved(wholes[index], 'whole'))
    for (index, kind), row in zip(owners, others):
        points[index]['moved'].append(moved(row, kind))

    done = [row for row in points + check_rows if row['ok']]
    failed = [row for row in points + check_rows if not row['ok']]
    lost = [entry for row in points for entry in row.get('moved', []) if not entry['ok']]
    seconds = sorted(row['seconds'] for row in done) or [0.0]
    stage(f'{len(done)} points done, {len(failed)} failed, {len(lost)} moved runs failed; a waveform took '
          f'{seconds[len(seconds) // 2]:.2f} s (median), {seconds[-1]:.2f} s at most')
    from collections import Counter
    stage(f'the switch at {len(switch)} near points, {sum(not row["ok"] for row in switch)} failed; the frame ended by '
          f'{dict(Counter(row.get("frame") for row in switch))}')
    for row in failed[:10]:
        stage(f'failed at q {row["q"]}, chi {row["chi1"]}, {row["chi2"]}: {row["error"]}')
    off = max((abs(wrap(row['attach']['2,2']['rel'] - math.pi)) for row in done), default=0.0)
    stage(f'(2,2) stands at pi to {off:.1e} rad at every point')
    # The run with the whole dynamics attaches at the same time of the same orbit as the model's own, where its
    # delay is positive: how far its phases part from the model's
    apart = max((abs(wrap(entry['modes'][key][0] - row['attach'][key]['rel'])) for row in points
                 for entry in row.get('moved', []) if entry['kind'] == 'whole' and entry['ok'] for key in entry['modes']),
                default=0.0)
    stage(f'where the delay is positive, the whole dynamics move the phases {apart:.1e} rad at most')
    kinds = {'held': 0, 'clipped': 0, 'strip': 0, 'short': len(short)}
    widths = set()
    for row in points:
        if not row['ok']:
            continue
        b = row['branch']
        p = predicted(row)
        kinds['clipped'] += p < 0
        kinds['strip'] += -10 <= p < 0
        if b['D_ext'] > b['t_end'] - b['t_fine']:
            kinds['held'] += 1
            widths.add(round(b['t_end'] - b['t_fine'], 6))
    stage(f'of the grid: {kinds["held"]} with t_ISCO held at the fine dynamics\' start (W {sorted(widths)[:6]}), '
          f'{kinds["clipped"]} clipped to the end, {kinds["strip"]} of them in (5,5)\'s strip, '
          f'{kinds["short"]} with a positive delay')
    table = {
        'model': 'SEOBNRv5HM', 'pyseobnr': TOOLS['version'], 'python': platform.python_version(),
        'made': time.strftime('%Y-%m-%dT%H:%M:%SZ', time.gmtime()),
        'units': 'times in M (total mass); strain r h / M with the nu pyseobnr gives it; h = sum h_lm -2Y_lm',
        'phases': 'psi = arg h_lm + m Phi at t_match, Phi the orbital phase of the dynamics (the vector from the '
                  'lighter body to the heavier); rel = arg h_lm - (m / 2) a22 + (m / 2) pi, a22 the (2,2)\'s phase at '
                  't_attach followed continuously from the start, in the turn where it stands within half a turn of '
                  'pi - 2 Phi there; lag = a22 + 2 Phi - pi at t_attach; t_match = t_attach, and t_attach - 10 M '
                  'for (5,5); moved: [rel, |h_lm|, d|h_lm|/dt] of each mode',
        'part': 'e19', 'step': STEP, 'deep': DEEP, 'strip': STRIP,
        'dynamics': 'stock' if options.stock else {'step': DENSE_STEP, 'end_step': END_STEP, 'end_span': END_SPAN},
        'grid': {'q': qs, 'chi1': chi1s, 'chi2': chi2s}, 'near': near, 'modes': [list(mode) for mode in MODES],
        # The tables' grids, which v5_table.mjs takes from the last run it is given, and the near table's switch
        'tables': {'main': {'q': GRID_Q, 'chi1': MAIN_CHI1, 'chi2': GRID_SPIN},
                   'near': {'q': GRID_NEAR_Q, 'chi1': NEAR_CHI1, 'chi2': NEAR_SPIN}},
        'switch_span': SWITCH_SPAN, 'switch': switch,
        'samples': SAMPLES, 'inspiral': INSPIRAL,
        'start_check': {'q': 3.0, 'chi1': 0.5, 'chi2': 0.3, 'moved': moved_by},
        'points': points, 'checks': check_rows, 'seconds': time.time() - START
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
