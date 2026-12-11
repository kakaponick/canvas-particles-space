#!/usr/bin/env python3
"""
Past the spins NRSur7dq4 is trained on, 0.8: how the scene reads the moment a pair meets there
(src/lib/remnant_fit.ts, meetMoment; stretch.py, `moment`), measured.

The moment is where the pair's orbital frequency, by the model's dynamics for the state it meets in, comes up to
the one it meets at (stretch.py, `meets`). Past spins of 0.8 the model extrapolates, and its orbital frequency
stops climbing node by node. So there the scene reads what the spins in the plane do to the moment, the shift (the
moment less that of the pair with the same spins along the orbit alone), with each spin held to 0.8 along its own
direction, and grows it as each spin's size over 0.8. For states drawn any way, q and both spins' sizes even over a
range and their directions over the sphere, this prints

  how many states' orbital frequency falls between two nodes from 20 M before the peak on
  the shift read with the spins held and grown, less the model's own at the full spins: where the model's
  frequency climbs, and where it falls

first the same rule a fifth inside the trained range, spins of 0.64 to 0.8 read at 0.64, where the model's own
shift is to be trusted, then past it, read at 0.8.

    ~/e15/gws/bin/python -I scripts/remnant/past_spins.py <NRSur7dq4.h5> [--states 4000] [--seed 15]

The environment is scripts/remnant/env_dynamics.sh's. Some 10 ms a state.
"""
import argparse
import json
import math
import os
import sys

import numpy as np

HERE = os.path.dirname(os.path.abspath(__file__))
# The folder's own module, which python -I leaves off the path
sys.path.insert(0, HERE)
import stretch  # noqa: E402

GROUPS = [
    ('q 1 to 4, spins to 0.8', 1, 4, 0, 0.8, None),
    ('q 4 to 6, spins to 0.8', 4, 6, 0, 0.8, None),
    ('q 1 to 4, spins of 0.64 to 0.8, read at 0.64', 1, 4, 0.64, 0.8, 0.64),
    ('q 1 to 4, spins of 0.8 to 0.9, read at 0.8', 1, 4, 0.8, 0.9, 0.8),
    ('q 1 to 4, spins of 0.9 to 0.998, read at 0.8', 1, 4, 0.9, 0.998, 0.8),
    ('q 4 to 6, spins of 0.9 to 0.998, read at 0.8', 4, 6, 0.9, 0.998, 0.8)
]


def main ():
    parser = argparse.ArgumentParser()
    parser.add_argument('nrsur')
    parser.add_argument('--states', type=int, default=4000)
    parser.add_argument('--seed', type=int, default=15)
    args = parser.parse_args()
    os.nice(19)
    dynamics = stretch.read(args.nrsur)
    with open(os.path.join(HERE, 'turn.json')) as file:
        grid = json.load(file)['grid']
    times = dynamics['times']
    first = int(np.searchsorted(times, -20.0))
    rng = np.random.default_rng(args.seed)

    def spin (size):
        z = rng.uniform(-1, 1)
        turn = rng.uniform(0, 2 * math.pi)
        across = math.sqrt(1 - z * z)
        return size * np.array([across * math.cos(turn), across * math.sin(turn), z])

    along = lambda v: np.array([0.0, 0.0, v[2]])

    def shift (q, heavy, light):
        rate = stretch.grid_read(grid, 'rate', q, heavy[2], light[2])
        return stretch.meets(dynamics, q, rate, heavy, light) - stretch.meets(dynamics, q, rate, along(heavy), along(light))

    def told (values):
        if not len(values):
            return 'no state'
        off = np.abs(np.array(values))
        return f'{len(off)} states, {math.sqrt(np.mean(off ** 2)):.3f} rms, {np.median(off):.3f} median, {np.percentile(off, 90):.3f} nine in ten, {off.max():.3f} at most'

    for name, q_low, q_high, low, high, at in GROUPS:
        falls, own, climbing, falling = 0, [], [], []
        for _ in range(args.states):
            q = float(rng.uniform(q_low, q_high))
            sizes = rng.uniform(low, high, 2)
            heavy, light = spin(sizes[0]), spin(sizes[1])
            rates = stretch.orbits(dynamics, q, heavy, light)
            fell = any(rates[node + 1] < rates[node] for node in range(first, len(times) - 2))
            falls += fell
            if at is None:
                continue
            real = shift(q, heavy, light)
            grown = shift(q, heavy * at / sizes[0], light * at / sizes[1]) * sizes[0] * sizes[1] / (at * at)
            own.append(real)
            (falling if fell else climbing).append(grown - real)
        print(f'{name}: of {args.states} states, {falls} whose orbital frequency falls between two nodes from {times[first]:.1f} M on', flush=True)
        if at is not None:
            print(f'  the model\'s own shift, M: {told(own)}')
            print(f'  held and grown, less the model\'s own, M, where its frequency climbs: {told(climbing)}')
            print(f'  where it falls: {told(falling)}', flush=True)


if __name__ == '__main__':
    main()
