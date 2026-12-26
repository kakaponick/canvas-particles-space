"""The box of the maps, the wind by height as GOES tracked its clouds, and where the station's panel stands in each frame"""

import sys, json, time, numpy as np, cupy as cp
from series import *
from cupyx.scipy.ndimage import gaussian_filter as gf, map_coordinates as mc
from PIL import Image

# as far east as the station sees a cloud nine kilometres up over the Earth's edge
BOX = (-172, 36.5, -133.75, 64.5)
WIDE, TALL = 9216, 8192
# degrees a pixel of the maps
EAST, NORTH = (BOX[2] - BOX[0]) / WIDE, (BOX[3] - BOX[1]) / TALL
WZ = [0, 3, 6, 8, 10, 14]
WE = np.array([-4, -4.5, 9, 20.5, 24.5, 25]) / 1e3
WN = np.array([-6, -5.5, 2.5, 3.8, 3.4, 3]) / 1e3
PANEL = {
    2932: (780, 1097, 3430),
    2933: (780, 1097, 3430),
    2934: (890, 1170, 3460),
    2935: (890, 1170, 3460),
    2936: (920, 1280, 3350),
    2937: (1200, 1490, 3210),
    2938: (1250, 1515, 3210),
    2939: (1200, 1530, 3205),
    2940: (1141, 1531, 3205),
    2941: (1230, 1650, 2970),
    2942: (1086, 1670, 2960),
}
