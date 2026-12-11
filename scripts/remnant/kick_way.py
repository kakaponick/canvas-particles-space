#!/usr/bin/env python3
"""
The kick of a pair with its spins along the orbit past NRSur7dq4Remnant's reach, read off the pair's wave: the
momentum its modes carry away (Ruiz, Takahashi, Alcubierre and Nunez 2008, arXiv:0707.4654, eq. 3.14 and 3.15),
laid along the line the two meet on (scripts/remnant/kick_way.json, which build.py lays into the scene's table).

A wave r h / M = sum of h_lm times the spin-weighted harmonics of weight -2, h = h_plus - i h_cross, carries
off the momentum

    dP_+ / dt = 1 / (8 pi) sum over l, m of h'_lm ( a_lm conj(h'_l,m+1) + b_l,-m conj(h'_l-1,m+1)
                                                    - b_l+1,m+1 conj(h'_l+1,m+1) ),   P_+ = P_x + i P_y
    dP_z / dt = 1 / (16 pi) sum of h'_lm ( c_lm conj(h'_lm) + d_lm conj(h'_l-1,m) + d_l+1,m conj(h'_l+1,m) )

    a_lm = sqrt((l - m) (l + m + 1)) / (l (l + 1)),   c_lm = 2 m / (l (l + 1)),
    b_lm = sqrt((l - 2) (l + 2) (l + m) (l + m - 1) / ((2 l - 1) (2 l + 1))) / (2 l),
    d_lm = sqrt((l - 2) (l + 2) (l - m) (l + m) / ((2 l - 1) (2 l + 1))) / l,

h' the rate of a mode, and the hole left flies the other way, at that momentum over its mass.

The wave is NRHybSur3dq8's (Varma et al. 2019, arXiv:1812.07865: spins along the orbit, trained to q = 8 and spins
of 0.8, its modes to l = 4 but (4,1) and (4,0), and (5,5)), from 3 000 M before its peak to 130 M after, every
0.1 M; the hole's mass NRSur3dq8Remnant's (arXiv:1809.09125). Four habits the reading owes its numbers to:

  - the momentum is counted from the centre of the circle it runs round as the pair turns, its mean over the
    line's first two turns: counted from the first sample it moves by 1 km/s with where the wave starts (from
    -1 500 to -6 000 M), from the centre by 0.02;
  - the line is the wave's own, as the frame of arXiv:1705.07089 is: its phase -arg(h_22) / 2, the half turn that
    leaves open settled by h_33, whose phase against the line is -pi / 2 for every pair (NRSur7dq4's by its own
    orbital phase: -1.61 to -1.64 rad from 3 000 to 1 000 M before the peak; h_21's turns over with the spins);
  - the two meet at the top of |h_22|, found between the samples by the parabola through the three about it: the
    line turns 0.13 to 0.23 rad a M there, half a degree in the 0.05 M a sample is off by;
  - every mode counts, the m = 0 ones too (without them the heavier at -0.8 and the lighter at +0.8, q = 6, kick
    25 km/s off; without (5,5) 7 to 10; without l = 4 20 to 35).

gwsurrogate hands back a precessing model's dynamics only when asked (precessing_opts={'return_dynamics': True}),
and a model of spins along the orbit holds none: its line is read off its (2,2). Two models' kicks are held to
one another in the frame 100 M before the peak, where both remnants give theirs: as the two meet they part by the
line's turn over what stands between the models' tops of |h_22|, which is flat (NRSur7dq4's and NRHybSur3dq8's
stand up to 0.9 M apart at q = 4, 7 degrees of the line, where 100 M before the kicks agree within one).

    ~/e15/gws/bin/python -I scripts/remnant/kick_way.py check <NRHybSur3dq8.h5> <fit_3dq8.h5> <fit_7dq4.h5>
    ~/e15/gws/bin/python -I scripts/remnant/kick_way.py grid <NRHybSur3dq8.h5> <fit_3dq8.h5> [--workers 3] [--no-write]

`check` holds the reading to numerical relativity's own kicks, both remnants' (surfinBH), in the coorbital frame
100 M before the peak: NRSur7dq4Remnant's at pairs of q to 4, NRSur3dq8Remnant's at q 4 to 8, and says where the
kick of a pair without spin points along q. `grid` reads the kick as the two meet over q 4 to 8, even in ln q, and
the spins of turn.json's grid, and at pairs off those nodes, into kick_way.json. The data is env_wave.sh's and
fetch.sh's, the environment env_dynamics.sh's.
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

OUT = os.path.join(HERE, 'kick_way.json')
TURN = os.path.join(HERE, 'turn.json')
C_KM_S = 299792.458
# The wave's samples, in M about the peak of its whole amplitude
START, END, STEP = -3000.0, 130.0, 0.1
# arg(h_33 e^{3 i phi}) of a pair whose line from the lighter to the heavier stands at the phase phi
HALF_TURN_33 = -math.pi / 2
# The grid's ends in q, the fit's share of the scene's kick beginning at the first (REMNANT_TRAINED) and the wave's
# model trained to the second, and its nodes between, even in ln q
Q_FROM, Q_TO, Q_NODES = 4.0, 8.0, 6

# The models, loaded once and shared by the workers
wave = None
remnant = None


def momentum (times, modes):
    """The momentum a wave has carried off by each of its times, in the binary's mass times c: P_x + i P_y and
    P_z. `modes` holds h_lm by (l, m), each over `times`; a mode it does not hold counts for nothing."""
    from scipy.interpolate import CubicSpline
    rates = {key: CubicSpline(times, mode.real).derivative()(times) + 1j * CubicSpline(times, mode.imag).derivative()(times) for key, mode in modes.items()}
    none = np.zeros(len(times), dtype=complex)
    rate = lambda l, m: rates.get((l, m), none)
    a = lambda l, m: math.sqrt((l - m) * (l + m + 1)) / (l * (l + 1))
    b = lambda l, m: math.sqrt((l - 2) * (l + 2) * (l + m) * (l + m - 1) / ((2 * l - 1) * (2 * l + 1))) / (2 * l)
    c = lambda l, m: 2 * m / (l * (l + 1))
    d = lambda l, m: math.sqrt((l - 2) * (l + 2) * (l - m) * (l + m) / ((2 * l - 1) * (2 * l + 1))) / l
    plus = np.zeros(len(times), dtype=complex)
    along = np.zeros(len(times))
    for (l, m), own in rates.items():
        plus += own * (a(l, m) * np.conj(rate(l, m + 1)) + b(l, -m) * np.conj(rate(l - 1, m + 1)) - b(l + 1, m + 1) * np.conj(rate(l + 1, m + 1)))
        along += (own * (c(l, m) * np.conj(own) + d(l, m) * np.conj(rate(l - 1, m)) + d(l + 1, m) * np.conj(rate(l + 1, m)))).real
    step = np.diff(times)
    carried = lambda flux: np.concatenate([[0], np.cumsum(0.5 * (flux[1:] + flux[:-1]) * step)])
    return carried(plus / (8 * math.pi)), carried(along / (16 * math.pi))


def whole (modes):
    """A wave's modes with those of m < 0 a pair with its spins along the orbit leaves unsaid: h_l,-m =
    (-1)^l conj(h_lm)."""
    out = dict(modes)
    for (l, m), mode in modes.items():
        if m > 0 and (l, -m) not in out:
            out[(l, -m)] = (-1) ** l * np.conj(mode)
    return out


def line_phase (times, modes, early=-1000.0):
    """The phase of the line from the lighter hole to the heavier over a wave's `times`: -arg(h_22) / 2, the half
    turn that leaves open settled by h_33 at `early`."""
    phase = -np.unwrap(np.angle(modes[(2, 2)])) / 2
    at = int(np.searchsorted(times, early))
    off = np.angle(modes[(3, 3)][at]) + 3 * phase[at] - HALF_TURN_33
    return phase + (0 if math.cos(off) > 0 else math.pi)


def kick_of (times, modes, mass):
    """The kick a wave gives the hole of `mass` it leaves, in c, x + i y in the wave's own frame; the phase of the
    line over its times; and the time the two meet, the top of |h_22|."""
    plus, _ = momentum(times, modes)
    line = line_phase(times, modes)
    turns = int(np.searchsorted(line, line[0] + 4 * math.pi))
    centre = np.trapezoid(plus[:turns], times[:turns]) / (times[turns - 1] - times[0])
    size = np.abs(modes[(2, 2)])
    top = int(np.argmax(size))
    before, at, after = size[top - 1], size[top], size[top + 1]
    met = times[top] + 0.5 * (before - after) / (before - 2 * at + after) * (times[top + 1] - times[top])
    return -(plus[-1] - centre) / mass, line, met


def read (q, heavy, light):
    """NRHybSur3dq8's wave of a pair, the heavier's mass over the lighter's `q` and their spins along the orbit,
    and the kick it gives: `kick_of`'s three, after the wave's times."""
    times = np.arange(START, END, STEP)
    _, modes, _ = wave(q, [0, 0, heavy], [0, 0, light], times=times, f_low=0)
    mass, _ = remnant.mf(q, [0, 0, heavy], [0, 0, light], allow_extrap=True)
    return (times, *kick_of(times, whole(modes), mass))


def as_met (pair):
    """The kick of a pair (q, the heavier's spin, the lighter's) along the line the two meet on and across it, in c."""
    times, kick, line, met = read(*pair)
    kick *= np.exp(-1j * np.interp(met, times, line))
    return [float(kick.real), float(kick.imag)]


def load (args, *others):
    """The wave's model and the remnant's, surfinBH's data linked into its own folder; and any other remnant asked."""
    global wave, remnant
    import gwsurrogate
    import surfinBH
    from surfinBH._dataPath import DataPath
    os.makedirs(DataPath(), exist_ok=True)
    for file in (args.remnant, *others):
        home = os.path.join(DataPath(), os.path.basename(file))
        if not os.path.exists(home):
            os.symlink(os.path.abspath(file), home)
    wave = gwsurrogate.LoadSurrogate(args.wave)
    remnant = surfinBH.LoadFits('NRSur3dq8Remnant')
    return f'NRHybSur3dq8 (gwsurrogate {gwsurrogate.__version__}) and NRSur3dq8Remnant (surfinBH {surfinBH.__version__})'


def said (kick):
    return f'{abs(kick) * C_KM_S:6.1f} km/s at {math.degrees(np.angle(kick)):+7.1f}'


def check (args):
    import surfinBH
    load(args, args.seven)
    seven = surfinBH.LoadFits('NRSur7dq4Remnant')
    rng = np.random.default_rng(15)
    for name, model, q_from, q_to in (('NRSur7dq4Remnant', seven, 1, 4), ('NRSur3dq8Remnant', remnant, 4, 8)):
        apart, errors, turned = [], [], []
        for _ in range(args.pairs):
            q, heavy, light = float(rng.uniform(q_from, q_to)), float(rng.uniform(-0.8, 0.8)), float(rng.uniform(-0.8, 0.8))
            times, kick, line, _ = read(q, heavy, light)
            mine = kick * np.exp(-1j * np.interp(-100.0, times, line))
            theirs, error = model.vf(q, [0, 0, heavy], [0, 0, light])
            theirs = complex(theirs[0], theirs[1])
            apart.append(abs(mine - theirs) * C_KM_S)
            errors.append(float(np.linalg.norm(error)) * C_KM_S)
            turn = math.degrees((np.angle(mine / theirs)))
            if abs(theirs) * C_KM_S > 50:
                turned.append(abs(turn))
            print(f'q {q:.3f}, spins {heavy:+.2f} and {light:+.2f}: the wave {said(mine)}, {name} {said(theirs)} (its error {errors[-1]:.1f}); apart {apart[-1]:.1f} km/s, {turn:+.1f} degrees', flush=True)
        print(f'{name}, {args.pairs} pairs of q {q_from} to {q_to}: the wave\'s kick {np.sqrt(np.mean(np.square(apart))):.1f} km/s from it (rms; {max(apart):.1f} at most), its own error estimate {np.sqrt(np.mean(np.square(errors))):.1f} (rms); '
              f'{max(turned):.1f} degrees at most where it kicks at over 50 km/s ({len(turned)} pairs)', flush=True)
    print('without spin, the kick against the line as they meet: ' + ', '.join(f'q {q}: {said(complex(*as_met((q, 0, 0))))}' for q in (1.5, 2, 3, 4, 5, 6, 7, 8, 9, 10)))
    # Past the grid the scene has the kick at its last node fall as the masses' part of the fit (Gonzalez et al.
    # 2007): held here to the wave's model where it extrapolates, at q = 10
    masses = lambda q: (q / (1 + q) ** 2) ** 2 * (q - 1) / (q + 1) * (1 - 0.93 * q / (1 + q) ** 2)
    off = []
    for heavy, light in ((0, 0), (-0.8, -0.8), (-0.8, 0.8), (-0.4, 0), (0.4, 0), (0.8, -0.8), (0.8, 0.8)):
        held = complex(*as_met((Q_TO, heavy, light))) * masses(10) / masses(Q_TO)
        theirs = complex(*as_met((10, heavy, light)))
        off.append(abs(held - theirs) * C_KM_S)
        print(f'q 10, spins {heavy:+.1f} and {light:+.1f}: the kick at q {Q_TO:.0f} fallen as the masses\' part {said(held)}, the wave\'s model extrapolating {said(theirs)}; apart {off[-1]:.1f} km/s', flush=True)
    print(f'the most the two stand apart at q 10: {max(off):.1f} km/s')


def grid (args):
    from multiprocessing import Pool
    source = load(args)
    with open(TURN) as file:
        spins = json.load(file)['grid']
    ratios = [round(math.exp(math.log(Q_FROM) + (math.log(Q_TO) - math.log(Q_FROM)) * node / (Q_NODES - 1)), 6) for node in range(Q_NODES)]
    heavies, lights = spins['chi1'], spins['chi2']
    nodes = [(q, heavy, light) for q in ratios for heavy in heavies for light in lights]
    # Pairs off the nodes: sixteen of the range the wave's model is trained in, eight past its spins
    rng = np.random.default_rng(28)
    pairs = [(float(rng.uniform(Q_FROM, Q_TO)), float(rng.uniform(-0.8, 0.8)), float(rng.uniform(-0.8, 0.8))) for _ in range(16)]
    for index in range(8):
        past = lambda: float(rng.uniform(0.8, 0.998) * rng.choice([-1, 1]))
        within = lambda: float(rng.uniform(-0.8, 0.8))
        pairs.append((float(rng.uniform(Q_FROM, Q_TO)), past() if index % 3 != 1 else within(), past() if index % 3 != 0 else within()))
    # The models are loaded: the workers share them
    with Pool(min(args.workers, 3)) as pool:
        kicks = pool.map(as_met, nodes + pairs, chunksize=8)
    table = {'q': ratios, 'chi1': heavies, 'chi2': lights, 'kick': np.array(kicks[:len(nodes)]).reshape(len(ratios), len(heavies), len(lights), 2).tolist()}
    checks, worst = [], [0.0, 0.0]
    for index, ((q, heavy, light), kick) in enumerate(zip(pairs, kicks[len(nodes):])):
        held = [stretch.grid_read({**table, 'part': np.asarray(table['kick'])[..., part]}, 'part', q, heavy, light) for part in range(2)]
        off = math.hypot(held[0] - kick[0], held[1] - kick[1]) * C_KM_S
        trained = index < 16
        worst[0 if trained else 1] = max(worst[0 if trained else 1], off)
        checks.append({'q': q, 'chi1': heavy, 'chi2': light, 'trained': trained, 'kick': kick})
        print(f'q {q:.3f}, spins {heavy:+.3f} and {light:+.3f}: the wave {said(complex(*kick))}, the grid {said(complex(*held))}, apart {off:.2f} km/s')
    sizes = np.hypot(*np.moveaxis(np.asarray(table['kick']), -1, 0)) * C_KM_S
    print(f'{len(nodes)} nodes, q {ratios}: kicks of {sizes.min():.1f} to {sizes.max():.1f} km/s; off the nodes the grid\'s cubic stands {worst[0]:.2f} km/s from the wave at most at spins to 0.8, {worst[1]:.2f} past them')
    if args.no_write:
        return
    with open(OUT, 'w', newline='\n') as file:
        json.dump({
            'source': f'{source}: the kick of a pair with its spins along the orbit, in c, as the momentum its wave carries off leaves it (scripts/remnant/kick_way.py), along the line from the lighter hole to the heavier as the two meet, at the top of |h_22|, and across it (the orbit\'s axis cross the line); q the heavier\'s mass over the lighter\'s, chi1 the heavier\'s spin along the orbit and chi2 the lighter\'s. `grid` holds it at each node, q the slowest; `checks` at pairs off the nodes, `trained` those within the spins the wave\'s model is trained on',
            'grid': table,
            'checks': checks
        }, file, indent=1)
        file.write('\n')
    print(f'wrote {OUT}')


def main ():
    parser = argparse.ArgumentParser()
    parser.add_argument('command', choices=['check', 'grid'])
    parser.add_argument('wave')
    parser.add_argument('remnant')
    parser.add_argument('seven', nargs='?')
    parser.add_argument('--pairs', type=int, default=12)
    parser.add_argument('--workers', type=int, default=3)
    parser.add_argument('--no-write', action='store_true')
    args = parser.parse_args()
    warnings.simplefilter('ignore')
    os.nice(19)
    if args.command == 'check':
        if not args.seven:
            raise SystemExit('check holds the reading to fit_7dq4.h5 too: name it third')
        check(args)
    else:
        grid(args)


if __name__ == '__main__':
    main()
