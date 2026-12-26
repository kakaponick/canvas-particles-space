"""The stars and the galaxies of films/tenfold as places in space, each file a shape of the field ('points:',
src/lib/shape_spec.ts), three 32-bit floats a place (across, down, away), the Sun at the middle. Every place is a
measured one; none is made up or cloned.

stars.f32, in units of 10^19 metres: the 65 536 nearest stars of the HYG catalogue with a distance (Hipparcos, Gliese
and Yale), out to some 250 parsecs.

galaxies.f32, in units of 10^25 metres, three catalogues, each where it is the best:
- to 9 Mpc, the Updated Nearby Galaxy Catalog (Karachentsev and others, 2013), distances measured, without the two the
  scene draws itself, the Milky Way and Andromeda;
- from there to 120 Mpc, the 2MASS Redshift Survey (Huchra and others, 2012) over the whole sky;
- past 120 Mpc, the Sloan Digital Sky Survey's main galaxies (DR7, the MPA-JHU list), which cover a quarter of the
  sky: the wedges are where the telescope looked.
slice.f32, in units of 10^25 metres: every galaxy of the same Sloan list within 1.25 degrees of the sky's equator, the
nearest 65 536 of them, none left out. A slice that thin shows the filaments, walls and voids a deep crowd hides. It lies
on the frame as the Earth's axis sees it, right ascension 185 degrees up.

A redshift is turned into the comoving distance of a flat universe (H0 = 70, matter 0.3). The clusters' own speeds
stretch them along the line of sight (the fingers of god), and are left as measured.

The axes are the Galaxy's: its disc lies on the frame seen from its north, longitude 0, its centre, CENTRE degrees from
the right, as the scene's own Milky Way lies ("powers", src/lib/film_powers.ts).

The catalogues:
  https://github.com/astronexus/HYG-Database, hyg/v3/hyg_v38.csv.gz
  HEASARC TAP (https://heasarc.gsfc.nasa.gov/xamin/vo/tap/sync), its default VOTable:
    SELECT name, ra, dec, distance, log_ks_luminosity FROM neargalcat
    SELECT lii, bii, ks_mag_0_tot, radial_velocity FROM twomassrsc
  https://wwwmpa.mpa-garching.mpg.de/SDSS/DR7/Data/gal_info_dr7_v5_2.fit.gz

usage: python films/tenfold/places.py <hyg.csv.gz> <neargalcat.xml> <twomassrsc.xml> <gal_info_dr7_v5_2.fit.gz>
       films/tenfold"""
import base64
import csv
import gzip
import io
import re
import sys

import numpy as np

hyg_path, near_path, mrs_path, sdss_path, out = sys.argv[1:6]
MPC = 3.0857e22
UNIT = 1e25
MOST = 65536  # the places a shape holds (SHAPE_POINTS)
CENTRE = 200.0
PC = 3.0857e16
STAR_UNIT = 1e19
NEAR, FAR = 9.0, 120.0
DEEPEST = 0.22  # the main survey thins to its brightest galaxies past this redshift
STRIP, UP = 1.25, 185.0  # the slice: its half width in declination, and the right ascension that points up the frame
rng = np.random.default_rng(7)


def votable(path):
    """The columns of a BINARY VOTable of text, doubles, floats and integers."""
    text = open(path, encoding='utf-8').read()
    fields = [dict(re.findall(r'(\w+)="([^"]*)"', head)) for head in re.findall(r'<FIELD([^>]*)>', text)]
    raw = base64.b64decode(re.search(r'<STREAM[^>]*>(.*?)</STREAM>', text, re.S).group(1))
    sizes = {'double': 'f8', 'float': 'f4', 'int': 'i4', 'short': 'i2', 'long': 'i8'}
    columns = {f['name']: [] for f in fields}
    at = 0
    while at < len(raw):
        for f in fields:
            if f['datatype'] == 'char':
                n = int.from_bytes(raw[at:at + 4], 'big')
                value = raw[at + 4:at + 4 + n].decode('utf-8', 'replace').strip()
                at += 4 + n
            else:
                dt = np.dtype('>' + sizes[f['datatype']])
                value = float(np.frombuffer(raw, dt, 1, at)[0])
                at += dt.itemsize
            columns[f['name']].append(value)
    return {name: np.array(values) for name, values in columns.items()}


def fits(path, wanted):
    """Columns of the first table of a gzipped FITS file."""
    f = gzip.open(path, 'rb')

    def header():
        cards = {}
        while True:
            block = f.read(2880)
            for i in range(0, 2880, 80):
                card = block[i:i + 80].decode('ascii', 'replace')
                if card.startswith('END'):
                    return cards
                if card[8:10] == '= ':
                    value = card[10:]
                    cards[card[:8].strip()] = value.split("'")[1].strip() if value.strip().startswith("'") else value.split('/')[0].strip()
    header()
    h = header()
    sizes = {'L': 'b', 'B': 'u1', 'I': '>i2', 'J': '>i4', 'K': '>i8', 'E': '>f4', 'D': '>f8'}
    row = []
    for i in range(1, int(h['TFIELDS']) + 1):
        form = h['TFORM%d' % i]
        n = int(form[:-1] or 1)
        name = h['TTYPE%d' % i]
        row.append((name, 'S%d' % n) if form[-1] == 'A' else (name, sizes[form[-1]], (n,)) if n > 1 else (name, sizes[form[-1]]))
    row = np.dtype(row)
    table = np.frombuffer(f.read(int(h['NAXIS2']) * int(h['NAXIS1'])), dtype=row)
    return [np.array(table[name], dtype=float) for name in wanted]


def unit(lon, lat):
    lon, lat = np.radians(lon), np.radians(lat)
    return np.stack([np.cos(lat) * np.cos(lon), np.cos(lat) * np.sin(lon), np.sin(lat)], axis=-1)


EQ_TO_GAL = np.array([[-0.0548755604, -0.8734370902, -0.4838350155],
                      [0.4941094279, -0.4448296300, 0.7469822445],
                      [-0.8676661490, -0.1980763734, 0.4559837762]])
turn = np.radians(CENTRE)


def on_frame(galactic):
    """Galactic places (to the centre, to longitude 90, north) as the frame's: across, down, away."""
    across = galactic[..., 0] * np.cos(turn) - galactic[..., 1] * np.sin(turn)
    up = galactic[..., 0] * np.sin(turn) + galactic[..., 1] * np.cos(turn)
    return np.stack([across, -up, -galactic[..., 2]], axis=-1)


# The comoving distance to a redshift, Mpc
_z = np.linspace(0, 1, 4001)
_step = 299792.458 / 70 / np.sqrt(0.3 * (1 + _z) ** 3 + 0.7)
_far = np.concatenate([[0], np.cumsum((_step[1:] + _step[:-1]) / 2 * np.diff(_z))])
comoving = lambda z: np.interp(z, _z, _far)

# The stars: the catalogue's x, y, z are parsecs on the equator's axes; 100 000 pc stands for no parallax
stars = list(csv.DictReader(io.TextIOWrapper(gzip.open(hyg_path), encoding='utf-8')))
stars = [s for s in stars if 0 < float(s['dist']) < 1000]
stars.sort(key=lambda s: float(s['dist']))
stars = stars[:MOST]
star_at = on_frame(np.array([[float(s[k]) for k in 'xyz'] for s in stars]) @ EQ_TO_GAL.T) * PC / STAR_UNIT
print('stars %d, to %.0f pc' % (len(stars), float(stars[-1]['dist'])))
for s, p in list(zip(stars, star_at))[:12]:
    print(' ', s['proper'] or s['gl'], s['dist'], 'pc', np.round(p, 5).tolist())
star_at.astype('<f4').tofile(out + '/stars.f32')

near = votable(near_path)
keep = (near['distance'] <= NEAR) & (near['distance'] > 0.01) & ~np.isin(near['name'], ['Milky Way', 'MESSIER031'])
near_at = on_frame(unit(near['ra'], near['dec'])[keep] @ EQ_TO_GAL.T) * near['distance'][keep, None]

mrs = votable(mrs_path)
far = comoving(mrs['radial_velocity'] / 299792.458)
keep = np.isfinite(far) & (far > NEAR) & (far <= FAR)
mrs_at = on_frame(unit(mrs['lii'], mrs['bii'])[keep]) * far[keep, None]

ra, dec, z, warning = fits(sdss_path, ['RA', 'DEC', 'Z', 'Z_WARNING'])
keep = (warning == 0) & (z < DEEPEST) & (comoving(np.maximum(z, 0)) > FAR)
at = np.unique(np.round(np.stack([ra[keep], dec[keep], z[keep]], axis=-1), 4), axis=0)
print('SDSS galaxies past %g Mpc: %d of %d' % (FAR, len(at), len(z)))
room = MOST - len(near_at) - len(mrs_at)
at = at[np.sort(rng.choice(len(at), min(room, len(at)), replace=False))]
sdss_at = on_frame(unit(at[:, 0], at[:, 1]) @ EQ_TO_GAL.T) * comoving(at[:, 2])[:, None]

places = np.concatenate([near_at, mrs_at, sdss_at]) * MPC / UNIT
print('UNGC %d, 2MRS %d, SDSS %d, all %d' % (len(near_at), len(mrs_at), len(sdss_at), len(places)))
print('farthest %.0f Mpc' % (np.linalg.norm(places, axis=1).max() * UNIT / MPC))
print('spans (10^25 m):', np.round(np.abs(places).max(axis=0), 2))
m31 = near['name'] == 'MESSIER031'
if m31.any():
    p = on_frame(unit(near['ra'], near['dec'])[m31] @ EQ_TO_GAL.T)[0] * near['distance'][m31][0]
    print('Andromeda, Mpc across, down, away:', np.round(p, 3))
    # Its plane as the scene's Galaxy Tilt and Tilt Direction: its long axis 37.7 degrees east of north, its disc 77.5
    # degrees off facing us, its north-west side the nearer
    sight = unit(near['ra'][m31][0], near['dec'][m31][0])
    east = np.cross([0, 0, 1], sight) / np.hypot(sight[0], sight[1])
    north = np.cross(sight, east)
    angle, leans = np.radians([37.7, 77.5])
    long_axis = np.cos(angle) * north + np.sin(angle) * east
    short_axis = np.cos(leans) * (np.cos(angle) * east - np.sin(angle) * north) + np.sin(leans) * sight
    pole = on_frame(EQ_TO_GAL @ np.cross(long_axis, short_axis))
    print('its Tilt %.1f, Tilt Direction %.1f' % (np.degrees(np.arccos(-pole[2])), np.degrees(np.arctan2(pole[0], pole[1]))))
places.astype('<f4').tofile(out + '/galaxies.f32')

keep = (warning == 0) & (z > 0.002) & (np.abs(dec) <= STRIP)
at = np.unique(np.round(np.stack([ra[keep], dec[keep], z[keep]], axis=-1), 4), axis=0)
far = comoving(at[:, 2])
first = np.argsort(far)[:MOST]
round_, up = np.radians(at[first, 0] - UP), np.radians(at[first, 1])
slice_at = far[first, None] * np.stack([-np.sin(round_) * np.cos(up), -np.cos(round_) * np.cos(up), -np.sin(up)], axis=-1) * MPC / UNIT
print('slice %d of %d, to %.0f Mpc, redshift %.3f' % (len(first), len(at), far[first].max(), at[first, 2].max()))
slice_at.astype('<f4').tofile(out + '/slice.f32')
