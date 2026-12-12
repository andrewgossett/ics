# Repeater coverage estimates

Open Incident map → **Estimate repeater coverage**, or choose a licensed site marker and **Estimate coverage** in the nearby-site map. Select a saved site or enter coordinates, verify both frequencies, then enter antenna heights above ground, gains in dBi, feedline/duplexer losses and transmitter powers. Receiver sensitivities must correspond to the desired mode and audio/BER criterion. Defaults are examples, not licensed or measured site parameters.

**Calculate & save estimate** downloads Mapzen Terrarium elevation tiles from AWS and calculates separate output/downlink and input/uplink budgets. Two-way display uses the weaker direction. A cell's reserve is received signal minus sensitivity, after the selected clutter and fade allowances. Green ≥10 dB reserve, yellow 0–10 dB, red <0 dB. These colors do not correspond to a statistical coverage percentage.

The simplified screening model uses ITU-R P.525 free-space attenuation and the ITU-R P.526 single knife-edge equation, applied recursively to dominant terrain edges. Secondary edges are counted only when protruding above their subpath line; unobstructed grazing samples do not accumulate repeated losses. Earth curvature uses the user-selected effective-earth-radius factor (default 4/3). This is **not ITM/Longley–Rice**, a full implementation of P.526, a measured contour or a certified public-safety coverage study. Bare-earth terrain cannot model buildings/trees; allowances are user estimates. Antennas are omnidirectional, with equal transmit/receive gains; tilt, directional patterns, reflection, multipath, interference and anomalous propagation are not modeled.

The polar grid uses 72 radials (5°) and 40–200 range samples, at ≤250 m intervals for supported radii (1–50 km). Terrain tiles use zoom 12. Native terrain source resolution and age vary geographically. Each colored sector represents its outer-edge radial sample; narrow ridges and holes between rays can be missed. Red cells remain red even if a farther cell recovers—coverage is never filled into a single range circle.

Inputs, terrain profiles, calculation time, terrain retrieval time and both result grids are retained with the incident, in backups and copied operational periods. Tiles are cached separately for reuse. Previously saved profiles can be recalculated offline at the same coordinates and radius. Failed terrain retrieval stops the calculation rather than inventing flat terrain. Saved visibility and direction apply to incident-map snapshots and packet map captures. Existing attached/custom map images must be recaptured to show a new layer.

References:
- ITU-R P.525: https://www.itu.int/rec/R-REC-P.525/en
- ITU-R P.526: https://www.itu.int/rec/r-rec-p.526/en
- Mapzen Terrain Tiles: https://registry.opendata.aws/terrain-tiles/
- Encoding and attribution: https://github.com/tilezen/joerd/tree/master/docs

Validation includes analytical free-space and single-edge cases, flat-path overcount prevention, ridge shadowing, antenna-height effects, power/gain/loss changes, uplink/downlink independence, saved-state validation and spatial-grid checks. This establishes implementation behavior, not empirical accuracy; verify candidate coverage with field tests and appropriate professional propagation studies.
