# films/dead_stars/moscow.png: Moscow at night from the ISS (NASA, ISS064-E-24687, 20.01.2021, in the public domain) as
# clip 2 lays it round the star, seen from straight above and to the star's own scale.
#   python films/dead_stars/moscow.py <iss064e024687~orig.jpg from images-assets.nasa.gov>
# The photograph is taken aslant: SLANT undoes it. Its scale is the ring road's, KM pixels a kilometre along the
# photograph's rows: an ellipse of 39.4 by 29.6 km, 109 km round, passes through its north-west, south-west and
# south-east sides at once. The picture is cut out over the star, which the scene draws, and fades to its edges.
import sys
from PIL import Image
import numpy as np

SLANT, KM, KREMLIN = 1.35, 62.0, (2664, 1735)
# The frame's 1080 pixels hold 48 km: a star 24 km across is half of it (STAR its rim in the picture's pixels)
SCALE = 22.5 / KM
WIDTH, UP, DOWN = 1080, 800, 960
STAR = 270

photo = Image.open(sys.argv[1]).convert('RGB')
half = WIDTH / 2 / SCALE
box = (KREMLIN[0] - half, KREMLIN[1] - UP / SCALE / SLANT, KREMLIN[0] + half, KREMLIN[1] + DOWN / SCALE / SLANT)
city = np.asarray(photo.crop(tuple(round(v) for v in box)).resize((WIDTH, UP + DOWN), Image.LANCZOS)).astype(float)
lit = np.clip((city - 9) / 246, 0, 1) ** 0.62 * 1.25
y, x = np.mgrid[0:UP + DOWN, 0:WIDTH]
r = np.hypot(x - WIDTH / 2 + 0.5, y - UP + 0.5)
smooth = lambda a, b, v: (lambda u: u * u * (3 - 2 * u))(np.clip((v - a) / (b - a), 0, 1))
alpha = smooth(STAR - 2, STAR + 46, r) * smooth(0, 120, y) * smooth(0, 300, UP + DOWN - 1 - y)
out = np.dstack([np.clip(lit, 0, 1) * 255, alpha * 255]).astype(np.uint8)
Image.fromarray(out, 'RGBA').save('films/dead_stars/moscow.png', optimize=True)
