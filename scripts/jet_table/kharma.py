"""One snapshot of the GRMHD library of Dhruv et al. 2025 (KHARMA; ApJS 277, 16; arXiv:2411.12647), averaged round
the spin's axis, at the snapshot's own grid.

A snapshot holds the primitives of 288 x 128 x 128 cells (r, theta, phi) in Funky Modified Kerr-Schild
coordinates (FMKS: r = exp(x1), theta a function of x1 and x2): the density, the internal energy, the velocity
relative to the normal observer (u-tilde) and the field B^i = *F^{it}, in units where G = M = c = 1, so a length
is r_g = G M / c^2 and a time r_g / c. From them this works out, cell by cell, the four-velocity u^mu, the
field's four-vector b^mu and b^2, and turns every vector into Kerr-Schild components (t, r, theta, phi); then it
averages round phi:

  rho, bsq          the density and b^2, so the magnetisation is sigma = <b^2> / <rho>
  mt, mr, mq, mp    the mass flux rho u^mu, so a tracer of the gas moves at dx^i / dt = <rho u^i> / <rho u^t>
  Br, Bq, Bp        B^r, B^theta, B^phi
  Eq, Er            v^phi B^r - v^r B^phi and v^theta B^phi - v^phi B^theta, v^i = u^i / u^t: the electric
                    field of ideal MHD, F_{t theta} = -sqrt(-g) Eq and F_{tr} = -sqrt(-g) Er, which give the rate
                    a line of the field turns at (Omega_F = -F_{t theta} / F_{theta phi} = -F_{tr} / F_{r phi})

all on the cells' centres (r, theta), with sqrt(-g) of Kerr-Schild coordinates (Sigma sin theta) and the step
d theta / d x2 for the flux function. The data are CC BY 4.0, credited in public/jets/CREDIT.md.
"""
import numpy as np
import h5py

KEYS = ["rho", "bsq", "mt", "mr", "mq", "mp", "Br", "Bq", "Bp", "Eq", "Er"]


def grid(h):
    """The cells' centres in Kerr-Schild r and theta, the derivatives of theta by x1 and x2, and the metric of
    FMKS coordinates (covariant and contravariant), from a snapshot's header"""
    a = float(h["a"][()])
    n1, n2 = int(h["n1"][()]), int(h["n2"][()])
    startx1 = float(h["startx1"][()])
    dx1, dx2 = float(h["dx1"][()]), float(h["dx2"][()])
    hs = float(h["hslope"][()])
    smooth = float(h["mks_smooth"][()])
    alpha_p = float(h["poly_alpha"][()])
    xt = float(h["poly_xt"][()])
    norm = float(h["poly_norm"][()])
    x1 = startx1 + (np.arange(n1) + 0.5) * dx1
    x2 = (np.arange(n2) + 0.5) * dx2
    X1, X2 = np.meshgrid(x1, x2, indexing="ij")
    r = np.exp(X1)
    thG = np.pi * X2 + 0.5 * (1 - hs) * np.sin(2 * np.pi * X2)
    y = 2 * X2 - 1
    thJ = norm * y * (1 + (y / xt) ** alpha_p / (alpha_p + 1)) + 0.5 * np.pi
    ex = np.exp(smooth * (startx1 - X1))
    th = thG + ex * (thJ - thG)
    dthG = np.pi + (1 - hs) * np.pi * np.cos(2 * np.pi * X2)
    dthJ = 2 * norm * (1 + (y / xt) ** alpha_p)
    th1 = -smooth * ex * (thJ - thG)
    th2 = dthG + ex * (dthJ - dthG)

    S = r * r + a * a * np.cos(th) ** 2
    s2 = np.sin(th) ** 2
    two = 2 * r / S
    g = np.zeros(r.shape + (4, 4))
    g[..., 0, 0] = -1 + two
    g[..., 0, 1] = g[..., 1, 0] = two * r
    g[..., 0, 3] = g[..., 3, 0] = -a * two * s2
    g[..., 1, 1] = r * r * (1 + two) + th1 * th1 * S
    g[..., 1, 2] = g[..., 2, 1] = th1 * th2 * S
    g[..., 1, 3] = g[..., 3, 1] = -r * a * s2 * (1 + two)
    g[..., 2, 2] = th2 * th2 * S
    g[..., 3, 3] = s2 * (S + a * a * s2 * (1 + two))
    gi = np.linalg.inv(g)
    return {"a": a, "r": r, "th": th, "th1": th1, "th2": th2, "g": g, "gi": gi, "dx2": dx2, "sqrtg": S * np.sin(th)}


def average(path):
    """The phi-averages of one snapshot, float64 arrays of the cells (r, theta), with its time and spin"""
    f = h5py.File(path, "r")
    geo = grid(f["header"])
    r, th1, th2, g, gi = geo["r"], geo["th1"], geo["th2"], geo["g"], geo["gi"]
    shape = r.shape
    lapse = 1 / np.sqrt(-gi[..., 0, 0])
    shift = gi[..., 0, 1:]
    gij = g[..., 1:, 1:]
    prims = f["prims"]
    n3 = prims.shape[2]
    sums = {k: np.zeros(shape) for k in KEYS}
    for k in range(n3):
        p = prims[:, :, k, :].astype(np.float64)
        rho = p[..., 0]
        tilde = p[..., 2:5]
        B = p[..., 5:8]
        gamma = np.sqrt(1 + np.einsum("...i,...ij,...j->...", tilde, gij, tilde))
        u = np.empty(shape + (4,))
        u[..., 0] = gamma / lapse
        u[..., 1:] = tilde - (gamma * lapse)[..., None] * shift
        lowered = np.einsum("...ij,...j->...i", g, u)
        bt = np.einsum("...i,...i->...", B, lowered[..., 1:])
        b = np.empty(shape + (4,))
        b[..., 0] = bt
        b[..., 1:] = (B + bt[..., None] * u[..., 1:]) / u[..., 0:1]
        bsq = np.einsum("...i,...ij,...j->...", b, g, b)
        ur = r * u[..., 1]
        uq = th1 * u[..., 1] + th2 * u[..., 2]
        up = u[..., 3]
        Br = r * B[..., 0]
        Bq = th1 * B[..., 0] + th2 * B[..., 1]
        Bp = B[..., 2]
        vr, vq, vp = ur / u[..., 0], uq / u[..., 0], up / u[..., 0]
        sums["rho"] += rho
        sums["bsq"] += bsq
        sums["mt"] += rho * u[..., 0]
        sums["mr"] += rho * ur
        sums["mq"] += rho * uq
        sums["mp"] += rho * up
        sums["Br"] += Br
        sums["Bq"] += Bq
        sums["Bp"] += Bp
        sums["Eq"] += vp * Br - vr * Bp
        sums["Er"] += vq * Bp - vp * Bq
    for k in KEYS:
        sums[k] /= n3
    sums["t"] = float(f["t"][()])
    sums["a"] = geo["a"]
    sums["r"] = r
    sums["th"] = geo["th"]
    sums["dth"] = th2 * geo["dx2"]
    sums["sqrtg"] = geo["sqrtg"]
    f.close()
    return sums
