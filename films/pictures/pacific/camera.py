"""the camera's own curve, told by the edge of the air over the clouds and by the same clouds at the series' several exposures: our light -> the photograph's linear one, on the brightness"""

import numpy as np

OURS = np.log(np.array([0.0005, 0.004, 0.018, 0.05, 0.12, 0.25, 0.5, 1.0, 2.5]))
SHOWS = np.log(np.array([0.0006, 0.0013, 0.0045, 0.026, 0.135, 0.40, 0.72, 0.93, 0.995]))


def shows(l, xp=np):
    return xp.interp(l, xp.asarray(OURS), xp.asarray(SHOWS))  # both in logarithms


def holds(l, xp=np):
    return xp.interp(l, xp.asarray(SHOWS), xp.asarray(OURS))
