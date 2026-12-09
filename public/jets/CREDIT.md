# The jets' tables

The `.jet` files here are made from the general-relativistic magnetohydrodynamic simulations of the library
of V. Dhruv et al. 2025, ApJS 277, 16 (arXiv:2411.12647), run with KHARMA and published at
https://thz.astro.illinois.edu/v3_grmhd.html under the Creative Commons Attribution 4.0 licence
(https://creativecommons.org/licenses/by/4.0/).

What was changed: of each model here (MAD at spins −0.94, −0.5, 0, +0.5 and +0.94, SANE at +0.5 and +0.94)
200 snapshots, t = 25 000 to 29 975 r_g/c, every 25, were averaged round the spin's axis,
resampled onto 96 cells of ln r by 96 of θ, and reduced to the magnetisation σ = b²/ρ, the mass-flux velocity,
the gas's energy at infinity −u_t weighed by its mass, the flux ψ, the field's rate of turning Ω_F and its pitch,
each a byte. `scripts/jet_table/fetch.py` and
`build.py` do it; `src/lib/jet_table.ts` reads the files.
