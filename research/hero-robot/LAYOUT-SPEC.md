# Real hero robot layout spec (phase 1)

Audit target: running app on port 5180, checkout `/Users/aiwithnex/orca/workspaces/personal-portfolio/design-md/apps/web`, commit `8ab31290583f59fbff998efa5859201a9ebd6e20` (`origin/dev`, fetched and reset before audit). No product implementation in this phase.

## Current anatomy and findings

- `apps/web/src/pages/home/ui/HomePage.tsx:1-57`: owns `theme` state, localStorage persistence and `ThemeToggle`; renders `Hero theme={theme}`.
- `apps/web/src/features/theme-toggle/ui/ThemeToggle.tsx:9-24`: sun/moon button; dark aria is `Switch to light mode`. Delete component/export, import, state/effect/localStorage, toggle, and all `[data-theme="light"]` branches/styles.
- `apps/web/src/widgets/hero/ui/Hero.tsx:11-58`: starts `XylophoneScene` canvas background and `RobotFace`; currently passes theme to both and owns two-column wrapper.
- `apps/web/src/widgets/hero/lib/XylophoneScene.ts`: 3D glass xylophone/helix (`xylophone-09.glb`), full-bleed absolute canvas, dark background uniform; theme and `setTheme` at lines 136, 176, 328+, camera/group responsive scale at 350-363. Current helix sits behind entire hero, useful as visual field but not robot anchor.
- `apps/web/src/widgets/hero/ui/RobotFace.tsx:9-65`: Three.js robot head, expression state initialized `neutral`, keyboard/click expression cycling, interactive robot.
- `apps/web/src/widgets/hero/ui/RobotFace.css:1-80`: wrapper max 440px; tablet max 300px; phone max 250px; wrapper bottom spacing is fluid. This explains ~140px visible head at current 800px viewport: wrapper is allocated right column but camera fit/body occupies only part of its canvas.
- `apps/web/src/widgets/hero/lib/robot/RobotScene.ts:421-429`: window/document pointer listeners already cover whole viewport; canvas currently `pointer-events:auto` and wrapper is button-like. Keep window-level tracking, make canvas/wrapper non-hit-testing except keyboard/tap interaction owner.
- `RobotScene.ts:487-490`: neutralizes pointer target after ~3s. Existing idle float/wobble must remain touch-gated and reduced-motion-safe in phase 2.
- `apps/web/src/widgets/hero/ui/HeroContent.tsx:5-20`: headline is “Engineering the / Future” bottom-left and subtitle “AI built for the real world”; ChatWidget is in content flow but its launcher is fixed.
- `apps/web/src/features/chat/ui/ChatWidget.css:2-31`: launcher 64px fixed bottom/right 40px, z-index 1001; open window fixed bottom 110px/right 40px z1000. Robot must preserve a 24px minimum clear zone around launcher/window.

## Chosen direction

Keep dark-only hero (`#000000`) and current lilpix neutral robot (dark cube, white square eyes, RGB dots) because it reads clearly against the xylo-glass and preserves the owner's existing visual language. Robot becomes a deliberate foreground subject, not a tiny object floating at helix center: place it in right visual zone, scale wrapper by fluid viewport/container rules, and keep helix behind it with its brightest tube arc offset away from text. Robot remains centered in visual row with breathing room below; never overlaps headline or launcher.

## Fluid sizing

Robot wrapper: portrait `clamp(264px, 74vw, 520px)`, landscape phone `clamp(260px, 64svh, 460px)`, tablet `clamp(420px, 58vw, 640px)`, desktop `clamp(520px, 67svh, 820px)`. Wrapper uses `aspect-ratio:1`, canvas fills it, `object-fit:contain`; visual body should target 58–72% of wrapper via camera fit so visible head is ~155–590px across listed screens. Hero uses `min-height:100svh`, safe-area padding, and visual row `min(available height, 82svh)` to survive 1280×600.

## Screen matrix

| Screen | Layout / robot wrapper result | Spiral placement | Robot anchor / bottom breathing room | Headline / CTA / chat clearance |
|---|---|---|---|---|
| 320×568 | stack; `clamp(264,74vw,520)` → 264px | full bleed, helix center-right, low contrast behind copy | robot centered visual row, wrapper 264px, balanced bottom breathing room | copy top 112px; no CTA overlap; fixed chat 56px safe inset, reserve 72px |
| 375×667 | stack; → 278px | center-right, arc behind visual only | centered, balanced visual flow | headline bottom copy before robot; chat fixed bottom-right |
| 390×844 | stack; → 289px | helix shifted 8% right and down to frame robot | centered visual row, ~289px wrapper; balanced bottom breathing room | headline/subtitle top; 24px gap to robot; chat fixed, 72px clearance |
| 430×932 | stack; → 318px | right-biased, bright arc behind robot edge | centered, ~318px; balanced bottom breathing room | copy first, CTA/content flow; launcher remains outside visual |
| 844×390 landscape | 42/58 columns; `clamp(260,64svh,460)` → 260px | helix fills right 58%, rotation keeps tube arc behind robot | right-center 260px, balanced bottom spacing within column | left headline max 340px; chat fixed bottom-right, 64px clear |
| 768×1024 | 43/57 columns; `clamp(420,58vw,640)` → 445px | right field, arc behind robot but not left copy | right-center 445px, balanced bottom spacing | left copy max 320px; chat fixed lower-right, 80px clear |
| 1024×768 | 42/58 columns; → 594px | right-heavy, camera preserves spiral rim | right-center 594px capped by 82svh; balanced bottom spacing | left max 400px; launcher clear by 88px |
| 1280×720 | 42/58 columns; `clamp(520,67svh,820)` → 520px, visual cap 590px | full bleed with focal arc at right 60% | robot right-center, 520px; balanced bottom breathing room | left max 500px; chat fixed 40px inset, 88px clear |
| 1280×600 | 42/58 columns; formula 520px, visual cap `82svh` → 456px | scale helix down with canvas, preserve black negative space | right-center 456px; bottom breathing room stays inside visual row | headline fits left; chat fixed 24px safe inset, no clip |
| 1366×768 | 42/58 columns; → 520px | focal arc behind robot right edge | right-center, balanced bottom breathing room | text max 540px, chat clear |
| 1440×900 | 42/58 columns; → 603px | arc right/back, low contrast behind copy | right-center 603px | left copy max 600px; chat clear |
| 1536×864 | 42/58 columns; → 579px | spiral center at 72vw, tube depth behind robot | right-center 579px | left max 640px; launcher outside |
| 1920×1080 | 42/58 columns; → 724px | helix broad, center at 74vw; keep brightest tube behind robot perimeter | right-center 724px; balanced bottom breathing room | headline max 760px; chat 40px inset and 96px clear |
| 2560×1440 | 42/58 columns; → 820px cap | spiral broad but capped to avoid crop | right-center 820px; balanced bottom breathing room | headline max 960px; fixed chat clear |

## Interaction contract for implementation

Window-level pointer tracking remains source of truth, including copy/empty hero space; use one listener and normalize to hero bounds. Canvas and robot visual must be `pointer-events:none`; put keyboard/tap reaction on an accessible nonvisual control only if needed. Desktop tracks continuously and returns target to neutral after ~3 seconds; touch has no continuous tracking, only gentle idle and tap reaction. `prefers-reduced-motion:reduce` disables pointer/idle transforms and looping pulse while retaining static neutral rendering. Layer order: black/xylo canvas z0, robot visual z10, copy z30, chat z1001.

## Baseline artifacts

Real current hero screenshots: `screenshots/real-390x844.png`, `real-768x1024.png`, `real-1280x720.png`, `real-1920x1080.png`; captured from port 5180 with Playwright viewport sizes. Static research server remains `http://100.81.175.22:5190/`.
