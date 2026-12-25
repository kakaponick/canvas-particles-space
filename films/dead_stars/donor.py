# films/dead_stars/donor.png: the neighbour of clip 9, a star that fills its Roche lobe, as its own gravity and the
# pulsar's shape it; and the path its gas takes, printed for the clip.
#   python films/dead_stars/donor.py
# The shape is the Roche potential's surface through the inner Lagrange point, a circular orbit and both stars' masses at
# their middles; its light goes as the surface's own gravity (von Zeipel's law: heat as g^0.25, light as g), darker toward
# the limb by 0.6. The gas leaves the point at rest and falls by the same potential and Coriolis' force. Lengths are in
# the pair's distance, the pulsar at (0, 0), the neighbour at (1, 0), turning the way that takes x to y.
import numpy as np
from PIL import Image

Q = 0.7                      # the neighbour's mass over the pulsar's
INCLINE = np.radians(62)     # the orbit's axis from the line of sight, as the clip's spinTilt
PLACE = np.radians(52)       # where the neighbour stands on its orbit in the clip
SIDE = 720
m1, m2 = 1 / (1 + Q), Q / (1 + Q)

def potential(x, y, z):
    r1 = np.sqrt(x * x + y * y + z * z); r2 = np.sqrt((x - 1) ** 2 + y * y + z * z)
    return -m1 / r1 - m2 / r2 - 0.5 * ((x - m2) ** 2 + y * y)

def pull(x, y, z):
    r1 = np.sqrt(x * x + y * y + z * z) ** 3; r2 = np.sqrt((x - 1) ** 2 + y * y + z * z) ** 3
    return np.array([-m1 * x / r1 - m2 * (x - 1) / r2 + (x - m2), -m1 * y / r1 - m2 * y / r2 + y, -m1 * z / r1 - m2 * z / r2])

xs = np.linspace(0.2, 0.9, 200001)
L1 = xs[np.argmax(potential(xs, 0 * xs, 0 * xs))]
LEVEL = potential(np.array(L1), 0.0, 0.0)

# The picture's axes in the pair's frame: right and up on the frame, and toward the eye
c, s = np.cos(INCLINE), np.sin(INCLINE)
def orbit(v):                # the scene's right, up, toward -> along the orbit at angle 0, 90, and its axis
    return np.array([v[0], v[1] * c - v[2] * s, v[1] * s + v[2] * c])
def pair(v):                 # -> the pair's own x (to the neighbour), y, z
    a = orbit(v); return np.array([a[0] * np.cos(PLACE) + a[1] * np.sin(PLACE), -a[0] * np.sin(PLACE) + a[1] * np.cos(PLACE), a[2]])
right, up, eye = pair(np.array([1.0, 0, 0])), pair(np.array([0, 1.0, 0])), pair(np.array([0, 0, 1.0]))

HALF = 0.46
v, u = np.meshgrid(np.linspace(HALF, -HALF, SIDE), np.linspace(-HALF, HALF, SIDE), indexing='ij')
hit = np.full(u.shape, np.nan)
base = np.array([1.0, 0, 0])[:, None, None] + right[:, None, None] * u + up[:, None, None] * v
def inside(p):
    return (potential(*p) < LEVEL) & (p[0] > L1) & (np.sqrt((p[0] - 1) ** 2 + p[1] ** 2 + p[2] ** 2) < 0.6)
steps = np.linspace(0.5, -0.5, 401)
for a, b in zip(steps[:-1], steps[1:]):
    p = base + eye[:, None, None] * b
    new = np.isnan(hit) & inside(p)
    if new.any():
        lo, hi = np.full(new.sum(), a), np.full(new.sum(), b)
        part = base[:, new]
        for _ in range(24):
            mid = (lo + hi) / 2; ok = inside(part + eye[:, None] * mid)
            hi = np.where(ok, mid, hi); lo = np.where(ok, lo, mid)
        hit[new] = hi
seen = ~np.isnan(hit)
p = base[:, seen] + eye[:, None] * hit[seen]
g = pull(*p); size = np.linalg.norm(g, axis=0)
mu = np.clip(-(g * eye[:, None]).sum(0) / size, 0, 1)
light = size / np.percentile(size, 90) * (0.4 + 0.6 * mu)
heat = np.clip(size / np.percentile(size, 90), 0.05, 1.2) ** 0.25
rng = np.random.default_rng(5)
grain = np.asarray(Image.fromarray((rng.random((90, 90)) * 255).astype(np.uint8)).resize((SIDE, SIDE), Image.BICUBIC)) / 255.0
light = light * (0.93 + 0.14 * grain[seen])
rgb = np.zeros((SIDE, SIDE, 4))
tone = np.stack([np.ones_like(heat), 0.40 + 0.34 * heat, 0.10 + 0.34 * heat ** 3])
rgb[seen, :3] = (np.clip(tone * light, 0, 1).T) ** (1 / 1.5)
rgb[..., 3] = seen
big = Image.fromarray((np.clip(rgb, 0, 1) * 255).astype(np.uint8), 'RGBA').resize((SIDE // 2, SIDE // 2), Image.LANCZOS)
big.save('films/dead_stars/donor.png', optimize=True)

# The stream: from the point, down to where it would meet its own disc
state = np.array([L1 - 0.004, 0, 0, 0]); path = []; dt = 0.0004
def rate(w):
    a = pull(w[0], w[1], 0.0); return np.array([w[2], w[3], a[0] + 2 * w[3], a[1] - 2 * w[2]])
for i in range(20000):
    path.append(state.copy())
    k1 = rate(state); k2 = rate(state + dt / 2 * k1); k3 = rate(state + dt / 2 * k2); k4 = rate(state + dt * k3)
    state = state + dt / 6 * (k1 + 2 * k2 + 2 * k3 + k4)
    if np.hypot(*state[:2]) < 0.3: break
path = np.array(path)
print(f'L1 {L1:.4f}, the picture {2 * HALF} across, the fall {len(path) * dt:.3f} (a turn is {2 * np.pi:.3f})')
pick = np.linspace(0, len(path) - 1, 15).astype(int)
print('[' + ', '.join(f'[{path[i][0]:.3f}, {path[i][1]:.3f}]' for i in pick) + ']')
