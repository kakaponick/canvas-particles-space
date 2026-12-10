# pyseobnr's own fits at points of the plane (IV_fits.py, MR_fits.py, nr_utils.bbh_final_mass_non_precessing_UIB2016,
# fits_Hamiltonian.NR_deltaT_NS + NR_deltaT),
# as JSON: what src/lib/merger_fits.ts is held to (scripts/laws/merger.mjs). The fits are plain Python over
# numpy, read from the package's source without installing it (pip download pyseobnr==0.3.7 --no-deps, and the
# folder pyseobnr/ of the unpacked source):
#
#   python v5_fits.py <the source's pyseobnr folder> scripts/ringdown/v5_fits.json
import importlib.util
import json
import sys

root = sys.argv[1]


def load (name, path):
    spec = importlib.util.spec_from_file_location(name, path)
    module = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(module)
    return module


iv = load('IV_fits', root + '/eob/fits/IV_fits.py')
mr = load('MR_fits', root + '/eob/fits/MR_fits.py')
nr = load('nr_utils', root + '/eob/utils/nr_utils.py')
hamiltonian = load('fits_Hamiltonian', root + '/eob/fits/fits_Hamiltonian.py')
MODES = [(2, 2), (2, 1), (3, 3), (3, 2), (4, 4), (4, 3), (5, 5)]
POINTS = [(1.0, 0.0, 0.0), (1.0, 0.8, 0.8), (1.0, 0.6, -0.3), (2.0, 0.3, -0.5), (3.0, 0.0, 0.0), (3.0, 0.8, 0.8),
          (4.5, -0.7, 0.2), (8.0, 0.5, 0.9), (19.0, -0.9, 0.0), (99.0, 0.95, -0.95),
          (400.0, -0.5, 0.3), (1100.0, 0.998, -0.998)]
rows = []
for q, chi1, chi2 in POINTS:
    m1, m2 = q / (1 + q), 1 / (1 + q)
    inputs = iv.InputValueFits(m1, m2, [0, 0, chi1], [0, 0, chi2])
    ringdown = mr.MergerRingdownFits(m1, m2, [0, 0, chi1], [0, 0, chi2])
    row = {'q': q, 'chi1': chi1, 'chi2': chi2}
    for name, values in (('amplitude', inputs.habs()), ('slope', inputs.hdot()), ('frequency', inputs.omega()),
                         ('c1f', ringdown.c1f()), ('c2f', ringdown.c2f()), ('d1f', ringdown.d1f()), ('d2f', ringdown.d2f())):
        row[name] = [float(values[mode]) for mode in MODES]
    row['finalMass'] = float(nr.bbh_final_mass_non_precessing_UIB2016(m1, m2, chi1, chi2))
    # As SEOBNRv5HM.__call__ adds them, ap and am in the binary's mass
    nu = m1 * m2
    row['attachDelay'] = float(hamiltonian.NR_deltaT_NS(nu) + hamiltonian.NR_deltaT(nu, m1 * chi1 + m2 * chi2, m1 * chi1 - m2 * chi2))
    rows.append(row)
with open(sys.argv[2], 'w') as file:
    json.dump({'pyseobnr': '0.3.7', 'modes': [list(mode) for mode in MODES], 'points': rows}, file, indent=1)
    file.write('\n')
print('wrote', len(rows), 'points')
