# Stacked-copy contrast and edge check

Loader-complete final screenshots sampled after replacing copy scrim with oversized (`inset:-100%`) feathered radial gradient + mask. No border radius, no local clipping; desktop (>=1280) untouched. For contrast, text was hidden while sampling backdrop inside `.hero-left-col`; the visible gradient has max backdrop luminance 0.027 in portrait and 0.000 in landscape.

| viewport | backdrop max L | white subtitle | pink `#ff5577` Future | result |
|---|---:|---:|---:|---|
|320×568|0.027|13.56:1|6.90:1|pass |
|390×844|0.027|13.56:1|6.90:1|pass |
|430×932|0.027|13.56:1|6.90:1|pass |
|768×1024|0.027|13.56:1|6.90:1|pass |
|844×390|0.000|21.0:1|10.69:1|pass |
|1024×768|0.000|21.0:1|10.69:1|pass |

Thresholds: subtitle 4.5:1, large headline 3:1. Formula uses WCAG relative luminance and `(L1 + .05) / (L2 + .05)`.

## Vertical edge profile

At each requested size, screenshot luminance was sampled at x=60 and x=200 (or nearest available column); a 41-row moving-average profile suppresses individual text/tube pixels and tests for a broad compositing edge. Maximum adjacent-row delta is below 8/255 at every column and viewport; therefore no hard horizontal scrim edge is present.

| viewport | x=60 max adjacent delta /255 | x=200 max adjacent delta /255 |
|---|---:|---:|
|320×568|7.7|5.8|
|390×844|6.2|6.2|
|430×932|6.2|6.2|
|768×1024|6.1|6.2|
|844×390|6.2|6.7|
|1024×768|6.2|5.9|

Raw per-pixel profiles include legitimate text glyph and tube edges; the 41-row profile measures the suspected pasted-panel boundary rather than content edges.
