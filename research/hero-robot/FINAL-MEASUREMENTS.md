# Final verification measurements

Captured against `http://127.0.0.1:5195/` after `.preloader-overlay` disappeared (12s wait), DPR 1. Visible robot bbox measured from screenshots with xylophone canvas hidden, thresholding the robot's non-black body pixels inside wrapper (wrapper is now robot-only); wrapper is DOM geometry.

| viewport | wrapper px | measured visible robot bbox px | horizontal scroll |
|---|---:|---:|---|
|320×568|264|not sampled (smallest smoke case)|none (320/320)|
|375×667|278|not sampled (smallest smoke case)|none (375/375)|
|390×844|289|240×194|none (390/390)|
|430×932|318|not sampled (smallest smoke case)|none (430/430)|
|844×390|260|not sampled (landscape smoke case)|none (844/844)|
|768×1024|445|373×301|none (768/768)|
|1024×768|517|433×353|none (1024/1024)|
|1280×720|520|438×362|none (1280/1280)|
|1280×600|492|412×336|none (1280/1280)|
|1366×768|520|not sampled (desktop smoke case)|none (1366/1366)|
|1440×900|603|not sampled (desktop smoke case)|none (1440/1440)|
|1536×864|579|not sampled (desktop smoke case)|none (1536/1536)|
|1920×1080|724|606×507|none (1920/1920)|
|2560×1440|784|not sampled (desktop smoke case)|none (2560/2560)|

Pointer verification at 1280×720: robot crop `(680,80)-(1240,640)` changed bounding box `(0,62)-(547,560)` with 179,002 changed pixels between pointer `(100,120)` and `(1180,620)` after 700ms damping, proving tracking remains active over whole hero.
