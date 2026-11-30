# Stacked-copy contrast check

After a feathered radial copy scrim (`.hero-left-col::before`) was added for widths ≤1024, loader-complete screenshots were sampled behind the headline/subtitle inside each `.hero-left-col` bounds (text pixels hidden during backdrop capture). The visible gradient has no hard edge; maximum sampled backdrop luminance in text zone is 0.027 portrait, 0.000 landscape.

| viewport | backdrop max luminance | white subtitle ratio | pink `#ff5577` Future ratio | result |
|---|---:|---:|---:|---|
|320×568|0.027|13.56:1|6.90:1|pass |
|390×844|0.027|13.56:1|6.90:1|pass |
|430×932|0.027|13.56:1|6.90:1|pass |
|768×1024|0.027|13.56:1|6.90:1|pass |
|844×390|0.000|21.0:1|10.69:1|pass |
|1024×768|0.000|21.0:1|10.69:1|pass |

Thresholds: subtitle 4.5:1, large headline 3:1. Formula uses WCAG relative luminance and `(L1 + .05) / (L2 + .05)`.
