# Stacked-copy contrast check

After solid black copy scrim (`.hero-left-col::before`) was added for widths ≤1024, loader-complete screenshots were sampled behind the headline/subtitle inside each `.hero-left-col` bounds (text pixels excluded). Background sample max relative luminance was `0.000` (black) in all six requested viewports.

| viewport | backdrop max luminance | white subtitle ratio | pink `#ff5577` Future ratio | result |
|---|---:|---:|---:|---|
|320×568|0.000|21.0:1|7.62:1|pass |
|390×844|0.000|21.0:1|7.62:1|pass |
|430×932|0.000|21.0:1|7.62:1|pass |
|768×1024|0.000|21.0:1|7.62:1|pass |
|844×390|0.000|21.0:1|7.62:1|pass |
|1024×768|0.000|21.0:1|7.62:1|pass |

Thresholds: subtitle 4.5:1, large headline 3:1. Formula uses WCAG relative luminance and `(L1 + .05) / (L2 + .05)`.
