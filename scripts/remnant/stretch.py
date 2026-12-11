"""
The last 100 M of NRSur7dq4's dynamics (Varma et al. 2019, arXiv:1905.09300; gwsurrogate's DynamicsSurrogate), as
the scene's table holds them and as the scene runs them back from the moment a pair meets (src/lib/last_stretch.ts).
build.py lays them into the table and writes the checks; last_stretch.py measures them against the model run
forwards.

The model's state y is the frame that follows the orbit's plane, a unit quaternion (4), the orbital phase in it
(1) and both spins in it (3 and 3). At each of its time nodes it holds nine fits of the state's rates there: the
plane's angular velocity along the coorbital x and y, the orbital frequency, and each spin's rate along the
coorbital x, y and z. A fit is a sum of coefficients times a product of powers of its seven inputs, x = [ln q laid
on -1 to 1 over the trained range, chiAx, chiAy, chiHat, chiBx, chiBy, chi_a] in the coorbital frame (remnant_fit.ts
has chiHat and chi_a), to the third power in q and the second in each of the rest. The model steps from node to
node (Adams-Bashforth, fourth order); between nodes its rate is a cubic through the four nodes round the moment.

Run back, as the scene runs it: from the moment they meet, in the frame they meet in (its x the line from the
lighter hole to the heavier, its z the orbit's axis), to each node before it in turn and so to the node at -100 M,
each step one of Runge and Kutta's fourth order, its two middle rates from the cubic through four nodes
(Lagrange's), the quaternion and the spins' sizes put back after each step as the model puts them.
"""
import math

import numpy as np

# How long before the peak of the whole amplitude the remnant's surrogate reads a pair, in M: a node of the model
BEFORE = -100.0
# A node's fits in the model's own order (its fit_data_batch), the h5 group's names
RATES = ['omega_orb_0', 'omega_orb_1', 'omega', 'chiA_0', 'chiA_1', 'chiA_2', 'chiB_0', 'chiB_1', 'chiB_2']
# ln q laid on -1 to 1 over the trained range, and the powers' ends (gwsurrogate's NRSur7dq4.get_fit_settings)
Q_OFFSET = -0.9857019407834238
Q_SLOPE = 1.4298059216576398
Q_POWERS = 3
SPIN_POWERS = 2


def read (path):
    """The nodes the run back reads: from the one before -100 M to the second after the peak."""
    import h5py
    with h5py.File(path, 'r') as file:
        times = file['t_ds'][()]
        at = int(np.argmin(np.abs(times - BEFORE)))
        if abs(times[at] - BEFORE) > 1e-6:
            raise SystemExit(f'no node at {BEFORE} M: the nearest is {times[at]}')
        last = int(np.searchsorted(times, 0.0)) + 1
        nodes = list(range(at - 1, last + 1))
        fits = []
        for node in nodes:
            group = file[f'ds_node_{node}']
            row = []
            for key in RATES:
                orders = group[f'{key}_bfOrders'][()].astype(int)
                coefs = group[f'{key}_coefs'][()].astype(float)
                if orders.shape != (len(coefs), 7) or orders.min() < 0 or orders[:, 0].max() > Q_POWERS or orders[:, 1:].max() > SPIN_POWERS:
                    raise SystemExit(f'node {node}, {key}: powers past {Q_POWERS} in q or {SPIN_POWERS} in a spin')
                row.append((orders, coefs))
            fits.append(row)
    return {'times': times[nodes].astype(float), 'fits': fits}


def laid (dynamics):
    """The table's numbers: the nodes, the fits a node, the two numbers that lay ln q; the nodes' times; then for
    each node each fit: its terms, each term's seven powers as one number (sum of power_j 4^j), its coefficients."""
    parts = [np.array([len(dynamics['times']), len(RATES), Q_OFFSET, Q_SLOPE]), dynamics['times']]
    for row in dynamics['fits']:
        for orders, coefs in row:
            parts += [np.array([len(coefs)], dtype=float), (orders * 4 ** np.arange(7)).sum(1).astype(float), coefs]
    return np.concatenate(parts)


def unlaid (table, at):
    """The dynamics read back out of the table's numbers from `at`, as the scene reads them, and where they end."""
    nodes, rates = int(table[at]), int(table[at + 1])
    offset, slope = float(table[at + 2]), float(table[at + 3])
    at += 4
    times = table[at:at + nodes].astype(float)
    at += nodes
    fits = []
    for _ in range(nodes):
        row = []
        for _ in range(rates):
            count = int(table[at])
            codes = table[at + 1:at + 1 + count].astype(int)
            coefs = table[at + 1 + count:at + 1 + 2 * count].astype(float)
            at += 1 + 2 * count
            row.append((np.stack([(codes >> (2 * j)) & 3 for j in range(7)], axis=1), coefs))
        fits.append(row)
    return {'times': times, 'fits': fits, 'offset': offset, 'slope': slope}, at


def rate_node (dynamics, node, q, y):
    """The state's rate by a node's fits (gwsurrogate's get_time_deriv_from_index)."""
    cos, sin = math.cos(y[4]), math.sin(y[4])
    ax, ay, az = y[5] * cos + y[6] * sin, -y[5] * sin + y[6] * cos, y[7]
    bx, by, bz = y[8] * cos + y[9] * sin, -y[8] * sin + y[9] * cos, y[10]
    eta = q / (1 + q) ** 2
    weighted = (q * az + bz) / (1 + q)
    hat = (weighted - 38 * eta / 113 * (az + bz)) / (1 - 76 * eta / 113)
    x = [dynamics.get('offset', Q_OFFSET) + dynamics.get('slope', Q_SLOPE) * math.log(q), ax, ay, hat, bx, by, (az - bz) / 2]
    powers = np.array([[value ** power for power in range(Q_POWERS + 1)] for value in x])
    inputs = np.arange(7)
    fit = [float(coefs @ powers[inputs, orders].prod(axis=1)) for orders, coefs in dynamics['fits'][node]]
    plane_x = fit[0] * cos - fit[1] * sin
    plane_y = fit[0] * sin + fit[1] * cos
    return np.array([
        -0.5 * y[1] * plane_x - 0.5 * y[2] * plane_y, -0.5 * y[3] * plane_y + 0.5 * y[0] * plane_x,
        0.5 * y[3] * plane_x + 0.5 * y[0] * plane_y, 0.5 * y[1] * plane_y - 0.5 * y[2] * plane_x,
        fit[2],
        fit[3] * cos - fit[4] * sin, fit[3] * sin + fit[4] * cos, fit[5],
        fit[6] * cos - fit[7] * sin, fit[6] * sin + fit[7] * cos, fit[8]
    ])


def rate (dynamics, t, q, y):
    """The state's rate at a moment: a node's own at a node, between two the cubic through the four round it."""
    times = dynamics['times']
    near = int(np.argmin(np.abs(times - t)))
    if times[near] == t:
        return rate_node(dynamics, near, q, y)
    first = int(np.searchsorted(times, t)) - 2
    total = np.zeros(11)
    for a in range(4):
        share = 1.0
        for b in range(4):
            if b != a:
                share *= (t - times[first + b]) / (times[first + a] - times[first + b])
        total += share * rate_node(dynamics, first + a, q, y)
    return total


def carry (dynamics, q, met, heavy, light):
    """A pair's state carried back from the moment it meets, `met` M before the peak of the whole amplitude, to
    100 M before that peak: the heavier's spin and the lighter's in the frame they meet in go in; out come both
    in the coorbital frame 100 M before, and that frame's x, y and z in the frame they meet in (three rows)."""
    heavy, light = np.asarray(heavy, dtype=float), np.asarray(light, dtype=float)
    sizes = (np.linalg.norm(heavy), np.linalg.norm(light))
    y = np.concatenate([[1.0, 0, 0, 0, 0.0], heavy, light])
    times = dynamics['times']
    # The table's second node is the one at -100 M (read)
    stops = [-met] + [float(t) for t in times[:0:-1] if t < -met]
    for start, stop in zip(stops[:-1], stops[1:]):
        step = stop - start
        k1 = rate(dynamics, start, q, y)
        k2 = rate(dynamics, start + step / 2, q, y + step / 2 * k1)
        k3 = rate(dynamics, start + step / 2, q, y + step / 2 * k2)
        k4 = rate(dynamics, stop, q, y + step * k3)
        y = y + step / 6 * (k1 + 2 * k2 + 2 * k3 + k4)
        y[:4] /= np.linalg.norm(y[:4])
        for at, size in ((5, sizes[0]), (8, sizes[1])):
            now = np.linalg.norm(y[at:at + 3])
            y[at:at + 3] = y[at:at + 3] * size / now if now > 0 else 0.0
    cos, sin = math.cos(y[4]), math.sin(y[4])
    back = lambda v: np.array([v[0] * cos + v[1] * sin, -v[0] * sin + v[1] * cos, v[2]])
    w, i, j, k = y[:4]
    turned = np.array([
        [1 - 2 * (j * j + k * k), 2 * (i * j - k * w), 2 * (i * k + j * w)],
        [2 * (i * j + k * w), 1 - 2 * (i * i + k * k), 2 * (j * k - i * w)],
        [2 * (i * k - j * w), 2 * (j * k + i * w), 1 - 2 * (i * i + j * j)]
    ])
    frame = np.array([turned @ [cos, sin, 0], turned @ [-sin, cos, 0], turned @ [0, 0, 1]])
    return back(y[5:8]), back(y[8:11]), frame, float(y[4])
