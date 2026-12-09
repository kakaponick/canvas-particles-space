"""Holds the gas's energy the jets' tables carry (energy in build.py: -g_t_nu <rho u^nu> / <rho> from kharma.py's
phi-averages of the mass flux, in Kerr-Schild components) against the same thing taken cell by cell: each cell's
four-velocity as kharma.py makes it, lowered by the snapshot's own metric (FMKS), its -u_t weighed by the cell's
density round the axis.

  python -I scripts/jet_table/check_energy.py [--snapshot <file.h5>] [--rows 260]

With no snapshot it writes one in KHARMA's layout round a hole of spin 0.9375 (the library's grid shape, fewer
cells, random primitives) into a temporary folder: a snapshot of the library at spin 0 does not reach the
spin's term. `--rows` reads only the first rows in r, for a file cut short. It prints how far apart the two are,
as a share of the energy, and exits 1 above 1e-9.

09.12.2026: 9.7e-16 on the made-up snapshot; 2.0e-15 on SANE 0's dump 5295 (the first 260 rows, to 534 r_g, of
a file a stopped fetch left at 93%, its missing end written as zeros).
"""
import argparse
import os
import sys
import tempfile

import h5py
import numpy as np

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import build  # noqa: E402
import kharma  # noqa: E402


def made_up(path):
    """A snapshot of 48 x 32 x 24 cells round a hole of spin 0.9375 on the library's grid, its primitives random"""
    rng = np.random.default_rng(7)
    alpha, xt = 14.0, 0.82
    n1, n2, n3 = 48, 32, 24
    with h5py.File(path, "w") as f:
        h = f.create_group("header")
        for key, value in {"a": 0.9375, "n1": n1, "n2": n2, "startx1": np.log(1.185), "dx1": np.log(1000 / 1.185) / n1, "dx2": 1.0 / n2,
                           "hslope": 0.3, "mks_smooth": 0.5, "poly_alpha": alpha, "poly_xt": xt,
                           "poly_norm": 0.5 * np.pi / (1 + 1 / (alpha + 1) / xt ** alpha)}.items():
            h[key] = value
        f["t"] = 0.0
        prims = np.empty((n1, n2, n3, 8), np.float32)
        prims[..., 0] = rng.uniform(0.05, 1.0, (n1, n2, n3))
        prims[..., 1] = rng.uniform(0.01, 0.5, (n1, n2, n3))
        prims[..., 2:5] = rng.normal(0, 0.4, (n1, n2, n3, 3))
        prims[..., 5:8] = rng.normal(0, 1.0, (n1, n2, n3, 3))
        f["prims"] = prims


def cell_by_cell(path):
    """The mean of rho (-u_t) over that of rho round the axis, each cell's u_t its four-velocity (kharma.py's
    making) lowered by the FMKS metric"""
    with h5py.File(path, "r") as f:
        geo = kharma.grid(f["header"])
        g, gi = geo["g"], geo["gi"]
        lapse = 1 / np.sqrt(-gi[..., 0, 0])
        shift = gi[..., 0, 1:]
        gij = g[..., 1:, 1:]
        prims = f["prims"]
        weighed = np.zeros(geo["r"].shape)
        mass = np.zeros(geo["r"].shape)
        for k in range(prims.shape[2]):
            p = prims[:, :, k, :].astype(np.float64)
            tilde = p[..., 2:5]
            gamma = np.sqrt(1 + np.einsum("...i,...ij,...j->...", tilde, gij, tilde))
            u = np.empty(geo["r"].shape + (4,))
            u[..., 0] = gamma / lapse
            u[..., 1:] = tilde - (gamma * lapse)[..., None] * shift
            weighed += p[..., 0] * -np.einsum("...j,...j->...", g[..., 0, :], u)
            mass += p[..., 0]
    return weighed / np.maximum(mass, 1e-300)


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--snapshot", default="")
    parser.add_argument("--rows", type=int, default=0)
    args = parser.parse_args()
    with tempfile.TemporaryDirectory() as folder:
        path = args.snapshot
        if not path:
            path = os.path.join(folder, "made_up.h5")
            made_up(path)
        averages = kharma.average(path)
        rows = slice(0, args.rows or averages["r"].shape[0])
        with np.errstate(invalid="ignore", divide="ignore"):
            closed = build.energy(averages, averages["rho"])[rows]
        direct = cell_by_cell(path)[rows]
    apart = float(np.max(np.abs(closed - direct) / np.maximum(np.abs(direct), 1e-300)))
    print("spin %.4f, %d x %d cells, r %.3f..%.1f: -u_t %.4f..%.4f, the closed form apart by %.3g of it" % (
        averages["a"], direct.shape[0], direct.shape[1], averages["r"][rows][0, 0], averages["r"][rows][-1, 0], direct.min(), direct.max(), apart))
    return 0 if apart < 1e-9 else 1


if __name__ == "__main__":
    sys.exit(main())
