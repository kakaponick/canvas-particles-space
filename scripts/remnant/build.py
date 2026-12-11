#!/usr/bin/env python3
"""
The table the scene reads NRSur7dq4Remnant from (src/lib/remnant_table.ts) and the checks its laws are held to
(scripts/remnant/checks.json), out of the models' own data of zenodo.org/records/3455886: the remnant's fits,
remnant_fits/fit_7dq4.h5 (131 603 608 bytes, md5 a54e41ecff465a427b32674c0a40a05e; scripts/remnant/fetch.sh fetches
it), the last 100 M of the dynamics of NRSur7dq4, NRSur7dq4.h5 (17 479 528 bytes, md5
8e033ba4e4da1534b3738ae51549fb98; env_dynamics.sh fetches it), the moment a pair meets (scripts/remnant/turn.json,
written by turn.py from those dynamics and the model's wave: the orbital frequency two meet at), and the kick a
wave leaves past the remnant's reach (scripts/remnant/kick_way.json, written by kick_way.py from NRHybSur3dq8's).

The remnant's model (Varma et al. 2019, arXiv:1905.09300; surfinBH's Fit7dq4): seven scalar fits, the remnant's
mass, its spin's three parts and its kick's three, each a Gaussian process regression over the same 1 528 runs of
numerical relativity. A fit's value at x = [ln q, chiAx, chiAy, chiHat, chiBx, chiBy, chi_a] is

    intercept + coef . x + data_mean + data_std * sum_i alpha_i C exp(-1/2 sum_j ((x_j - X_ij) / l_j)^2)

(sklearn's GaussianProcessRegressor.predict with the kernel C * RBF(l) + White, a linear fit taken out first and
the data normalized, as surfinBH's GPRPredictor puts them back). The file's 131.6 MB are the seven 1 528 x 1 528
Cholesky factors its error estimate reads; the value needs the runs' inputs X, once, and for each fit its weights
and fifteen numbers. The table holds, as doubles in base64 (--floats writes 32-bit floats and prints what they
cost):

    N, D, F                         the runs, the inputs of a run (7) and the fits (7)
    X                               N x D, a run's inputs in a row
    for each fit: h (D)             1 / (2 l_j^2)
                  coef (D)          the linear fit
                  offset            intercept + data_mean
                  w (N)             alpha_i C data_std
    the frequency a pair meets at   turn.json's grid: its sizes (3), its nodes in q, in the heavier's spin along
                                    the orbit and in the lighter's, and at each node the orbital frequency, rad a
                                    M, at which the (2,2) of the pair with those spins peaks
    the kick a wave leaves          kick_way.json's grid, laid the same way: at each node the kick in c along the
                                    line the two meet on, then across it
    the last stretch's dynamics    stretch.py's `laid`: the model's nodes from the one before -100 M to the second
                                    after the peak, each with its nine fits

    ~/e15/gws/bin/python -I scripts/remnant/build.py <fit_7dq4.h5> <NRSur7dq4.h5> [--floats] [--no-write]

It evaluates the table as the scene will (in numpy, doubles) against surfinBH at 400 points drawn over the
model's whole reach, q to 6 and spins to 1, and stops if they part by more than 1e-6 of the fit's own error
estimate (11.12.2026: 4.9e-8 at most, the kick along the axis, 4e-13 c; as 32-bit floats 0.15 of the estimate, the
spin's first part, and 0.13, 1.1e-6 c or 0.33 km/s, that kick); and the dynamics' rates read back out of the table
against gwsurrogate's own at 200 states, stopping past 1e-12. It then writes the checks: surfinBH's mass, spin and
kick with their error estimates at twelve points of the trained range (q to 4, spins to 0.8) and six of the range
it extrapolates to, twelve pairs carried back over their last 100 M as the scene carries them (stretch.py,
`carry`), and the moment the scene has a pair meet (`moment`) at those and at eight pairs with a spin over 0.8.
The environment is scripts/remnant/env_dynamics.sh's, which holds surfinBH and gwsurrogate both.
"""
import argparse
import base64
import json
import os
import sys

import h5py
import numpy as np

HERE = os.path.dirname(os.path.abspath(__file__))
# The folder's own module, which python -I leaves off the path
sys.path.insert(0, HERE)
import stretch  # noqa: E402

ROOT = os.path.dirname(os.path.dirname(HERE))
TABLE = os.path.join(ROOT, 'src', 'lib', 'remnant_table.ts')
CHECKS = os.path.join(HERE, 'checks.json')
TURN = os.path.join(HERE, 'turn.json')
KICK = os.path.join(HERE, 'kick_way.json')
# The fits in the table's order, each its group of the file
FITS = [('mf', None), ('chif', 0), ('chif', 1), ('chif', 2), ('vf', 0), ('vf', 1), ('vf', 2)]
NAMES = ['mass', 'spin x', 'spin y', 'spin z', 'kick x', 'kick y', 'kick z']


def read_fit (file, key, part):
    group = file[key] if part is None else file[key][f'comp_{part}']
    gpr = group['DICT_GPR_params']
    kernel = gpr['DICT_kernel_']
    if kernel['name'][()] != b'Sum' or kernel['DICT_k1']['name'][()] != b'Product' or kernel['DICT_k2']['name'][()] != b'WhiteKernel':
        raise SystemExit(f'{key} {part}: the kernel is not C * RBF + White')
    if kernel['DICT_k1']['DICT_k2']['name'][()] != b'RBF' or not group['doLinearFitBeforeGPR'][()]:
        raise SystemExit(f'{key} {part}: not an RBF kernel over a linear fit')
    if float(np.abs(gpr['_y_train_mean'][()]).max()) != 0:
        raise SystemExit(f'{key} {part}: the regression has a mean of its own')
    return {
        'X': gpr['X_train_'][()], 'alpha': gpr['alpha_'][()],
        'constant': float(kernel['k1__k1__constant_value'][()]), 'length': kernel['k1__k2__length_scale'][()],
        'mean': float(group['data_mean'][()]), 'std': float(group['data_std'][()]),
        'coef': group['DICT_lin_reg_params']['coef_'][()], 'intercept': float(group['DICT_lin_reg_params']['intercept_'][()])
    }


def fit_params (q, chiA, chiB):
    """surfinBH's Fit7dq4._get_fit_params."""
    eta = q / (1 + q) ** 2
    weighted = (q * chiA[2] + chiB[2]) / (1 + q)
    hat = (weighted - 38 * eta / 113 * (chiA[2] + chiB[2])) / (1 - 76 * eta / 113)
    return np.array([np.log(q), chiA[0], chiA[1], hat, chiB[0], chiB[1], (chiA[2] - chiB[2]) / 2])


def laid (fits, kind):
    """The table's numbers in its order, as `kind`."""
    X = fits[0]['X']
    count, inputs = X.shape
    parts = [np.array([count, inputs, len(fits)], dtype=float), X.ravel()]
    for fit in fits:
        parts += [0.5 / fit['length'] ** 2, fit['coef'], np.array([fit['intercept'] + fit['mean']]), fit['alpha'] * fit['constant'] * fit['std']]
    return np.concatenate(parts).astype(kind)


def evaluate (table, x):
    """Every fit's value at the fit parameters x, read from the table's numbers as the scene reads them."""
    table = table.astype(float)
    count, inputs, fits = (int(round(v)) for v in table[:3])
    X = table[3:3 + count * inputs].reshape(count, inputs)
    at = 3 + count * inputs
    values = []
    for _ in range(fits):
        h = table[at:at + inputs]
        coef = table[at + inputs:at + 2 * inputs]
        offset = table[at + 2 * inputs]
        w = table[at + 2 * inputs + 1:at + 2 * inputs + 1 + count]
        at += 2 * inputs + 1 + count
        values.append(offset + coef @ x + w @ np.exp(-((x - X) ** 2) @ h))
    return np.array(values)


def drawn (rng, q_most, spin_most):
    """A pair drawn evenly in q and in each spin's size, its direction even over the sphere."""
    def spin ():
        size = rng.uniform(0, spin_most)
        cos = rng.uniform(-1, 1)
        angle = rng.uniform(0, 2 * np.pi)
        sin = np.sqrt(1 - cos * cos)
        return [size * sin * np.cos(angle), size * sin * np.sin(angle), size * cos]
    return float(rng.uniform(1, q_most)), spin(), spin()


def main ():
    parser = argparse.ArgumentParser()
    parser.add_argument('file')
    parser.add_argument('dynamics')
    parser.add_argument('--floats', action='store_true')
    parser.add_argument('--no-write', action='store_true')
    args = parser.parse_args()

    with h5py.File(args.file, 'r') as file:
        fits = [read_fit(file, key, part) for key, part in FITS]
    for name, fit in zip(NAMES, fits):
        if not np.array_equal(fit['X'], fits[0]['X']):
            raise SystemExit(f'{name}: its runs are not the mass fit\'s')
    count = fits[0]['X'].shape[0]
    print(f'{count} runs, {fits[0]["X"].shape[1]} inputs; ln q {fits[0]["X"][:, 0].min():.4f} to {fits[0]["X"][:, 0].max():.4f}')
    for name, fit in zip(NAMES, fits):
        print(f'  {name}: C {fit["constant"]:.4g}, data_std {fit["std"]:.4g}, |alpha| to {np.abs(fit["alpha"]).max():.4g}, lengths {np.round(fit["length"], 2).tolist()}')

    # surfinBH reads its data from its own folder: the file is linked there
    import surfinBH
    from surfinBH._dataPath import DataPath
    home = os.path.join(DataPath(), 'fit_7dq4.h5')
    if not os.path.exists(home):
        os.makedirs(DataPath(), exist_ok=True)
        os.symlink(os.path.abspath(args.file), home)
    model = surfinBH.LoadFits('NRSur7dq4Remnant')

    def theirs (q, chiA, chiB):
        mf, chif, vf, mf_err, chif_err, vf_err = model.all(q, chiA, chiB, allow_extrap=True)
        return np.array([mf, *chif, *vf]), np.array([mf_err, *chif_err, *vf_err])

    doubles = laid(fits, np.float64)
    floats = laid(fits, np.float32)
    rng = np.random.default_rng(15)
    worst = {'doubles': np.zeros(7), 'floats': np.zeros(7)}
    absolute = {'doubles': np.zeros(7), 'floats': np.zeros(7)}
    least_error = np.full(7, np.inf)
    for index in range(400):
        q, chiA, chiB = drawn(rng, 6, 1) if index % 2 else drawn(rng, 4, 0.8)
        value, error = theirs(q, chiA, chiB)
        least_error = np.minimum(least_error, error)
        x = fit_params(q, chiA, chiB)
        for name, table in (('doubles', doubles), ('floats', floats)):
            off = np.abs(evaluate(table, x) - value)
            worst[name] = np.maximum(worst[name], off / error)
            absolute[name] = np.maximum(absolute[name], off)
    print('against surfinBH at 400 points, the most each fit is off, in its own error estimate there (and in its own unit):')
    for name in ('doubles', 'floats'):
        print(f'  as {name}: ' + ', '.join(f'{n} {w:.2e} ({a:.1e})' for n, w, a in zip(NAMES, worst[name], absolute[name])))
    print('  the least error estimate met: ' + ', '.join(f'{n} {e:.1e}' for n, e in zip(NAMES, least_error)))
    # The sums' own rounding: the kick along the axis adds weights of up to 1.2e4 to a few thousandths of c
    if worst['doubles'].max() > 1e-6:
        raise SystemExit('the table read as the scene reads it parts from surfinBH')

    # The checks: twelve points of the trained range, the first four chosen (equal holes without spin; a
    # superkick; spins along the orbit; the trained range's corner), then drawn, and six where it extrapolates
    rng = np.random.default_rng(1905)
    points = [
        (1.0, [0, 0, 0], [0, 0, 0]), (1.0, [0.8, 0, 0], [-0.8, 0, 0]), (2.0, [0, 0, 0.7], [0, 0, -0.5]),
        (4.0, [0.48, 0.48, 0.4], [-0.3, 0.6, -0.4])
    ]
    points += [drawn(rng, 4, 0.8) for _ in range(8)]
    points += [(5.0, [0.2, -0.5, 0.3], [0.1, 0.4, -0.6]), (6.0, [0, 0, 0], [0, 0, 0]), (1.5, [0.6, -0.5, 0.6], [-0.55, 0.6, 0.55])]
    points += [drawn(rng, 6, 1) for _ in range(3)]
    rows = []
    for index, (q, chiA, chiB) in enumerate(points):
        value, error = theirs(q, chiA, chiB)
        rows.append({
            'q': q, 'chiA': [float(v) for v in chiA], 'chiB': [float(v) for v in chiB], 'trained': index < 12,
            'mass': float(value[0]), 'mass_error': float(error[0]), 'spin': value[1:4].tolist(), 'spin_error': error[1:4].tolist(),
            'kick': value[4:7].tolist(), 'kick_error': error[4:7].tolist()
        })
    table = floats if args.floats else doubles
    with open(TURN) as file:
        turn = json.load(file)
    grid = turn['grid']
    with open(KICK) as file:
        kick = json.load(file)

    def laid_grid (nodes, key):
        """A grid's sizes, its nodes in q and in both spins, and its values, q's nodes the slowest."""
        return [np.array([len(nodes['q']), len(nodes['chi1']), len(nodes['chi2'])], dtype=table.dtype), *(np.array(nodes[axis], dtype=table.dtype) for axis in ('q', 'chi1', 'chi2')),
                np.array(nodes[key], dtype=table.dtype).ravel()]

    grids = laid_grid(grid, 'rate') + laid_grid(kick['grid'], 'kick')
    dynamics_at = table.size + sum(part.size for part in grids)
    dynamics = stretch.read(args.dynamics)
    table = np.concatenate([table, *grids, stretch.laid(dynamics).astype(table.dtype)])
    # The dynamics as the scene reads them back out of the table, against the model's own rates at each node
    held, end = stretch.unlaid(table.astype(float), dynamics_at)
    if end != table.size:
        raise SystemExit('the dynamics do not end where the table does')
    terms = sum(len(coefs) for row in held['fits'] for _, coefs in row)
    print(f'the dynamics: {len(held["times"])} nodes from {held["times"][0]:.2f} to {held["times"][-1]:.2f} M, {terms} terms')
    import gwsurrogate
    theirs_dynamics = gwsurrogate.LoadSurrogate(args.dynamics)._sur_dimless.dynamics_sur
    first = int(np.argmin(np.abs(theirs_dynamics.t - held['times'][0])))
    rng = np.random.default_rng(27)
    apart = 0.0
    for index in range(200):
        q, chiA, chiB = drawn(rng, 6, 1) if index % 2 else drawn(rng, 4, 0.8)
        quat = rng.normal(size=4)
        y = np.concatenate([quat / np.linalg.norm(quat), [rng.uniform(-15, 15)], chiA, chiB])
        node = index % len(held['times'])
        apart = max(apart, float(np.abs(stretch.rate_node(held, node, q, y) - theirs_dynamics.get_time_deriv_from_index(first + node, q, y)).max()))
    print(f'the dynamics\' rates read from the table against gwsurrogate\'s at 200 states: {apart:.1e} apart at most')
    if apart > 1e-12 and not args.floats:
        raise SystemExit('the dynamics read as the scene reads them part from gwsurrogate')
    # Pairs carried back as the scene carries them: eight of the trained range, four where the models extrapolate
    rng = np.random.default_rng(100)
    carried = []
    for index in range(12):
        q, heavy, light = drawn(rng, 4, 0.8) if index < 8 else drawn(rng, 6, 1)
        rate = float(rng.uniform(0.14, 0.21))
        met = stretch.meets(held, q, rate, heavy, light)
        chiA, chiB, frame, phase = stretch.carry(held, q, met, heavy, light)
        carried.append({'q': q, 'rate': rate, 'met': met, 'moment': stretch.moment(held, grid, q, heavy, light), 'heavy': [float(v) for v in heavy], 'light': [float(v) for v in light], 'trained': index < 8,
                        'chiA': chiA.tolist(), 'chiB': chiB.tolist(), 'frame': frame.ravel().tolist(), 'turn': -phase})
    # The moment the scene has a pair meet past the spins the model is trained on (stretch.py, `moment`): eight
    # pairs, the heavier's spin, the lighter's or both grown past 0.8 along their own directions
    past = []
    for index in range(8):
        q, heavy, light = drawn(rng, 6, 0.8)
        grown = [rng.uniform(0.8, 0.998) / np.linalg.norm(spin) if index % 3 != which else 1.0 for which, spin in enumerate((heavy, light))]
        heavy, light = [float(v * grown[0]) for v in heavy], [float(v * grown[1]) for v in light]
        past.append({'q': q, 'heavy': heavy, 'light': light, 'moment': stretch.moment(held, grid, q, heavy, light)})
    if args.no_write:
        return
    with open(CHECKS, 'w', newline='\n') as file:
        json.dump({
            'source': f'surfinBH {surfinBH.__version__}, NRSur7dq4Remnant (fit_7dq4.h5, md5 a54e41ecff465a427b32674c0a40a05e): the remnant\'s mass (in the pair\'s), spin and kick (in c) in the coorbital frame 100 M before the peak, each with the fit\'s own error estimate (1 sigma); q the heavier\'s mass over the lighter\'s, chiA the heavier\'s spin and chiB the lighter\'s in that frame',
            'points': rows,
            'turn': {'source': turn['source'], 'points': turn['checks']},
            'kick_way': {'source': kick['source'], 'points': kick['checks']},
            'carry': {
                'source': 'the last 100 M of NRSur7dq4\'s dynamics run back as the scene runs them (scripts/remnant/stretch.py, `carry`), in numpy from the table\'s own numbers: a pair as it meets, at the orbital frequency `rate`, which it comes up to `met` M before the peak of the whole amplitude (`meets`), the heavier\'s spin and the lighter\'s in the frame it meets in (x the line from the lighter to the heavier, z the orbit\'s axis); `chiA` and `chiB` the same spins in the coorbital frame 100 M before the peak, `frame` that frame\'s x, y and z in the frame they meet in, `turn` the radians the line turned between the two; `moment` the M before the peak the scene has that pair meet, its frequency the grid\'s (`moment`); `past`, that moment for pairs with a spin over 0.8',
                'points': carried,
                'past': past
            }
        }, file, indent=1)
        file.write('\n')
    kind = 'float32' if args.floats else 'float64'
    text = base64.b64encode(table.astype('<f4' if args.floats else '<f8').tobytes()).decode('ascii')
    with open(TABLE, 'w', newline='\n') as file:
        file.write(
            '// NRSur7dq4Remnant\'s fits (Varma et al. 2019), the last 100 M of NRSur7dq4\'s dynamics and the kick NRHybSur3dq8\'s\n'
            '// wave leaves, written by scripts/remnant/build.py out of the models\' own data: never edited by hand\n'
            '// (remnant_fit.ts and last_stretch.ts read it and say what it holds). '
            f'{count} runs of numerical relativity, seven fits,\n// {len(dynamics["times"])} nodes of the dynamics, {np.array(kick["grid"]["kick"]).size // 2} of the wave\'s kick, '
            f'as {kind} in base64. The page fetches it as a chunk of its own and hands\n// it to the scene (setRemnant).\n'
            f'export const REMNANT_TABLE = \'{text}\'\n'
        )
    print(f'wrote {TABLE} ({os.path.getsize(TABLE)} bytes, {table.size} numbers as {kind}) and {CHECKS}')


if __name__ == '__main__':
    main()
