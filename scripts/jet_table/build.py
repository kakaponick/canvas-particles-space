"""Builds the jets' table of each model of the GRMHD library from the phi-averages fetch.py keeps, into
public/jets/<KIND>_<spin>.jet, the file the page hands the scene (src/lib/jet_table.ts reads it, and says its
layout, which this writes: a change to one is a change to both).

  python -I scripts/jet_table/build.py --cache <folder> --out public/jets [--models MAD+0.94,...]
      [--radii 96] [--angles 96] [--points scripts/laws/jet_points.json]

  (on this machine with the Python, and from the cache, that fetch.py's head names)

A snapshot's averages, on its own grid (r even in its logarithm, theta bunched toward the equator near the
hole), are read between their cells onto the table's: `--radii` cells even in ln r from the grid's inner edge to
its outer (r_g), `--angles` cells even in theta from the axis the disc turns about (theta 0, where the
simulation's spin and the disc's angular momentum point) to the other side. Every snapshot the cache holds of
the model goes in, in the order of its time, at the library's own cadence between them.

What a cell holds, each as a byte:
  the motion block, the card's textures: sigma = <b^2> / <rho> (log10, -3 to 3); the speed a tracer of the
      gas moves at by the far camera's clock, dx^i / dt = <rho u^i> / <rho u^t> in r, r theta and r sin theta,
      each as the component it is of u = v / sqrt(1 - v^2), asinh(u / 0.05) / asinh(30 / 0.05); and the gas's
      energy at infinity over its rest mass, -u_t weighed by its mass (energy, below), as
      asinh((-u_t - 1) / 0.001) / asinh(10 / 0.001), so unbound (-u_t at least 1) is the upper half of the byte
  the lines block, the main thread's: the flux function psi (the field's lines are where it is one number),
      the rate a line turns at, Omega_F (c / r_g, -0.5 to 0.5), and the line's pitch, atan(B_phi / B_p) of a
      line traced away from the hole, over pi / 2
Each block goes channel by channel, each snapshot as the bytes it moved by since the one before (mod 256), and
the whole file is gzip's: 21 KB a snapshot where the bytes as they stand took 46.

With `--points <json>`, the first snapshot's own numbers at points between the table's cells are written there
as well, for the law that holds the table to the snapshot (scripts/laws/jets.mjs).
"""
import argparse
import glob
import gzip
import json
import os
import struct
import sys

import numpy as np

SIGMA_LOW, SIGMA_HIGH = -3.0, 3.0
SPEED_KNEE, SPEED_MOST = 0.05, 30.0
# The energy's byte, -u_t - 1 as asinh(that / KNEE) over asinh(MOST / KNEE): a byte's step is 8e-5 of the rest
# mass about -u_t = 1, where unbound starts, and the byte reaches -u_t from -9 to 11 (the library's gas
# stands between 0.17 and 5.7 outside the horizon)
ENERGY_KNEE, ENERGY_MOST = 0.001, 10.0
OMEGA_MOST = 0.5
# Every model's table stands on one grid of ln r, so the page reads the spins' tables between one another
# cell for cell: from just inside the least first radius of the library's grids (1.185 r_g, where KHARMA
# starts a grid round a hole of spin 0.9375, inside its horizon) to the 1 000 r_g every grid ends at. A
# model whose grid starts farther out (inside its own, larger horizon) repeats its first cell below it,
# where the scene's horizon takes all
R_IN, R_OUT = 1.18, 1000.0
HEADER = 64
MAGIC = b"JETS"
VERSION = 2
KINDS = {"SANE": 1, "MAD": 2}


def file_name(model):
    """MAD+0.94 is MAD_0.94.jet, SANE-0.5 is SANE_-0.5.jet, MAD0 is MAD_0.jet"""
    kind = model.rstrip("+-0123456789.")
    return "%s_%s.jet" % (kind, model[len(kind):].lstrip("+"))


def energy(s, rho):
    """The gas's energy at infinity over its rest mass, -u_t weighed by its mass, on a snapshot's own grid:
    -g_t_nu <rho u^nu> / <rho>, with Kerr's metric in the Kerr-Schild coordinates of kharma.py's mass flux,
    g_tt = -(1 - 2 r / Sigma), g_tr = 2 r / Sigma, g_tphi = -2 a r sin^2 theta / Sigma, Sigma = r^2 + a^2 cos^2 theta.
    The metric is the same all round the axis, so this is the mean of rho (-u_t) over that of rho, cell for
    cell, to the last digit (check_energy.py holds it against kharma.py's own four-velocity, lowered cell by
    cell). It is the gas's energy alone, without its heat and its field's share (step_jet.ts, the operator's
    yes of 09.12.2026)"""
    r, th, a = s["r"].astype(np.float64), s["th"].astype(np.float64), float(s["a"])
    two = 2 * r / (r * r + a * a * np.cos(th) ** 2)
    return ((1 - two) * s["mt"] - two * s["mr"] + a * two * np.sin(th) ** 2 * s["mp"]) / rho


def derived(s):
    """sigma, the tracer's speed (r, theta, phi; c), the gas's energy, Omega_F, the field's parts and psi on a
    snapshot's own grid"""
    r, th = s["r"].astype(np.float64), s["th"].astype(np.float64)
    rho = np.maximum(s["rho"], 1e-30)
    mt = s["mt"]
    Br, Bq, Bp = s["Br"], s["Bq"], s["Bp"]
    poloidal = Br * Br + r * r * Bq * Bq
    # The flux through a cap of the sphere about the north axis, 2 pi times the integral of B^r sqrt(-g) over
    # theta, summed over the snapshot's own cells in theta (their middles: half a cell's share in the first)
    dpsi = 2 * np.pi * Br * s["sqrtg"] * s["dth"]
    return {
        "sigma": s["bsq"] / rho,
        "vr": s["mr"] / mt, "vq": s["mq"] / mt * r, "vp": s["mp"] / mt * r * np.sin(th),
        "energy": energy(s, rho),
        # Omega_F = -F_{t theta} / F_{theta phi} = -F_{tr} / F_{r phi}, both at once, each weighed by its part
        # of the poloidal field (kharma.py)
        "omega": (s["Eq"] * Br - r * r * s["Er"] * Bq) / np.maximum(poloidal, 1e-300),
        # A line traced away from the hole: its turn round the axis over its length, B_phi / B_p taken along the
        # way out (the sign of B^r)
        "pitch": np.arctan2(r * np.sin(th) * Bp * np.sign(Br + 1e-300), np.sqrt(poloidal)) / (0.5 * np.pi),
        "psi": np.cumsum(dpsi, axis=1) - 0.5 * dpsi,
        "r": r, "th": th,
    }


def resample(field, r, th, lnr, theta):
    """A field of a snapshot's grid (r rows, theta columns) at the table's points: linear in ln r, then in theta
    along the snapshot's own theta of that radius"""
    lnr_grid = np.log(r[:, 0])
    out = np.empty((lnr.size, theta.size))
    position = np.clip(np.interp(lnr, lnr_grid, np.arange(lnr_grid.size)), 0, lnr_grid.size - 1)
    low = np.floor(position).astype(int)
    high = np.minimum(low + 1, lnr_grid.size - 1)
    share = position - low
    for k in range(lnr.size):
        a = np.interp(theta, th[low[k]], field[low[k]])
        b = np.interp(theta, th[high[k]], field[high[k]])
        out[k] = a * (1 - share[k]) + b * share[k]
    return out


def to_byte(share):
    return np.clip(np.rint(share * 255), 0, 255).astype(np.uint8)


def signed_byte(w):
    return to_byte(0.5 * (np.clip(w, -1, 1) + 1))


def speeds(vr, vq, vp):
    """The three components of a speed by the far camera's clock as bytes: each the component of u = gamma v,
    held under light's speed first"""
    speed = np.sqrt(vr * vr + vq * vq + vp * vp)
    held = np.where(speed > 0.999, 0.999 / np.maximum(speed, 1e-30), 1.0)
    gamma = 1 / np.sqrt(1 - np.minimum(speed * held, 0.999) ** 2)
    most = np.arcsinh(SPEED_MOST / SPEED_KNEE)
    return [signed_byte(np.arcsinh(c * held * gamma / SPEED_KNEE) / most) for c in (vr, vq, vp)]


def energy_byte(e):
    """The gas's energy at infinity over its rest mass, -u_t, as a byte: unbound (at least 1) is 128 and up"""
    return signed_byte(np.arcsinh((e - 1) / ENERGY_KNEE) / np.arcsinh(ENERGY_MOST / ENERGY_KNEE))


def channels(d, lnr, theta, psi_scale):
    """The eight channels of one snapshot at the table's cells, each (theta, r): the texture's rows of theta,
    r along each"""
    at = lambda key: resample(d[key], d["r"], d["th"], lnr, theta).T
    sigma = to_byte((np.log10(np.maximum(at("sigma"), 1e-30)) - SIGMA_LOW) / (SIGMA_HIGH - SIGMA_LOW))
    vr, vq, vp = speeds(at("vr"), at("vq"), at("vp"))
    return [sigma, vr, vq, vp, energy_byte(at("energy")), signed_byte(at("psi") / psi_scale), signed_byte(at("omega") / OMEGA_MOST),
            signed_byte(at("pitch"))]


def build(cache, model, out, radii, angles, points_path):
    files = sorted(glob.glob(os.path.join(cache, model, "*.npz")))
    if not files:
        print(model, "nothing in the cache")
        return
    snaps = [dict(np.load(f)) for f in files]
    times = np.array([float(s["t"]) for s in snaps])
    order = np.argsort(times)
    snaps = [snaps[i] for i in order]
    times = times[order]
    # The snapshots' times carry a float's noise: the step between them is a whole number of hundredths of
    # r_g / c (25 in the library's files we read), and every model's table must say the same one
    cadence = float(np.round(np.median(np.diff(times)), 2)) if len(times) > 1 else 25.0
    spin = float(snaps[0]["a"])
    lnr_in, lnr_out = float(np.log(R_IN)), float(np.log(R_OUT))
    lnr = lnr_in + (np.arange(radii) + 0.5) * (lnr_out - lnr_in) / radii
    theta = (np.arange(angles) + 0.5) * np.pi / angles
    ds = [derived(s) for s in snaps]
    # The flux a byte of psi is a share of: the most of |psi| the model reaches at the table's points
    psi_scale = max(float(np.max(np.abs(resample(d["psi"], d["r"], d["th"], lnr, theta)))) for d in ds)
    # Channel by channel, snapshot by snapshot, each the bytes it moved by since the one before
    planes = np.empty((8, len(ds), angles, radii), np.uint8)
    for k, d in enumerate(ds):
        planes[:, k] = np.stack(channels(d, lnr, theta, psi_scale))
    moved = planes.copy()
    moved[:, 1:] = planes[:, 1:] - planes[:, :-1]
    kind = KINDS[model.rstrip("+-0123456789.")]
    header = struct.pack("<4sIIIIffffffI", MAGIC, VERSION, radii, angles, len(ds), spin, lnr_in, lnr_out, cadence, float(np.round(times[0], 2)),
                         psi_scale, kind).ljust(HEADER, b"\0")
    os.makedirs(out, exist_ok=True)
    path = os.path.join(out, file_name(model))
    with open(path, "wb") as f:
        f.write(gzip.compress(header + moved.tobytes(), compresslevel=9, mtime=0))
    print(model, "spin %.4f" % spin, "%d snapshots from t=%.0f every %.1f" % (len(ds), times[0], cadence),
          "r %.3f..%.1f" % (np.exp(lnr_in), np.exp(lnr_out)), "%.2f MB" % (os.path.getsize(path) / 1e6), flush=True)
    if points_path:
        write_points(points_path, model, ds[0], spin, lnr_in, lnr_out, radii, angles, psi_scale, float(times[0]))


def write_points(path, model, d, spin, lnr_in, lnr_out, radii, angles, psi_scale, t0):
    """The first snapshot's own numbers at points between the table's cells: halfway between two cells in
    ln r and in theta, from near the hole out, near the axis and across the disc, read on the snapshot's grid,
    so the law sees what the bytes keep of the snapshot"""
    picked = []
    for i in [6, 20, 37, 52, 68, 84]:
        for j in [1, 4, 9, 17, 30, 47, 60, 78, 90]:
            if i >= radii - 1 or j >= angles - 1:
                continue
            lnr = lnr_in + (i + 1.0) * (lnr_out - lnr_in) / radii
            theta = (j + 1.0) * np.pi / angles
            one = lambda key: float(resample(d[key], d["r"], d["th"], np.array([lnr]), np.array([theta]))[0, 0])
            picked.append({"r": float(np.exp(lnr)), "theta": theta, "sigma": one("sigma"), "vr": one("vr"), "vtheta": one("vq"),
                           "vphi": one("vp"), "energy": one("energy"), "omega": one("omega"), "pitch": one("pitch"), "psi": one("psi") / psi_scale})
    data = {}
    if os.path.exists(path):
        with open(path) as f:
            data = json.load(f)
    data[file_name(model)] = {"spin": spin, "time": t0, "points": picked}
    with open(path, "w") as f:
        json.dump(data, f, indent=1)
        f.write("\n")


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--cache", required=True)
    parser.add_argument("--out", required=True)
    parser.add_argument("--models", default="MAD-0.94,MAD-0.5,MAD0,MAD+0.5,MAD+0.94,SANE-0.94,SANE-0.5,SANE0,SANE+0.5,SANE+0.94")
    parser.add_argument("--radii", type=int, default=96)
    parser.add_argument("--angles", type=int, default=96)
    parser.add_argument("--points", default="")
    args = parser.parse_args()
    for model in args.models.split(","):
        build(args.cache, model, args.out, args.radii, args.angles, args.points)


if __name__ == "__main__":
    sys.exit(main())
