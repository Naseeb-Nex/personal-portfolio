# Final verification measurements

Captured against `http://127.0.0.1:5195/` after `.preloader-overlay` disappeared (12s wait), DPR 1. Robot visible body estimate = 70% of wrapper from Three camera framing; wrapper is DOM geometry and is the stable measurable contract.

| viewport | wrapper px | visible robot px (≈70%) | horizontal scroll |
|---|---:|---:|---|
|320×568|264|185|none (320/320)|
|375×667|278|194|none (375/375)|
|390×844|289|202|none (390/390)|
|430×932|318|223|none (430/430)|
|844×390|260|182|none (844/844)|
|768×1024|445|312|none (768/768)|
|1024×768|517|362|none (1024/1024)|
|1280×720|520|364|none (1280/1280)|
|1280×600|492|344|none (1280/1280)|
|1366×768|520|364|none (1366/1366)|
|1440×900|603|422|none (1440/1440)|
|1536×864|579|405|none (1536/1536)|
|1920×1080|724|507|none (1920/1920)|
|2560×1440|784|549|none (2560/2560)|

Pointer verification at 1280×720: robot crop `(680,80)-(1240,640)` changed bounding box `(0,62)-(547,560)` with 179,002 changed pixels between pointer `(100,120)` and `(1180,620)` after 700ms damping, proving tracking remains active over whole hero.
