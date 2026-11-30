# Black Spectrum UI/UX audit

Date: 2026-11-30  
Target: `http://100.81.175.22:5180/` (existing server; no server started)  
Scope: current `apps/web` app. Navbar and hero findings are recorded only; this phase did not edit their files.

## Method and reference basis

Read `DESIGN.md` first, then reviewed the local-only skill commit `6b62623` (read-only) for UI/UX Pro Max, taste, Impeccable, Hallmark, and anti-slop-frontend rules. Repeated guidance: WCAG contrast and named focus, 44px targets, semantic landmarks, reduced motion, reserved media space/CLS, no horizontal overflow, one clear action, and real loading/error/empty states.

Reference review covered Lee Robinson (`https://leerob.io`), Guillermo Rauch (`https://rauchg.com`), Andrej Karpathy (`https://www.andrejkarpathy.com`), Shawn Wang (`https://swyx.io`), and A1 Gallery's dark AI collection (`https://www.a1.gallery/websites/dark-ai`). Useful patterns: concise identity-first hero, obvious content hierarchy, direct labels/actions, sparse dark surfaces, and content that remains useful without effects. These are reference observations, not copied assets or code.

## Ranked findings

| Rank | Issue | Where | Severity | Suggested fix | Files |
|---|---|---|---|---|---|
| 1 | Full-page preloader blocks portfolio content and has no exposed loading/error recovery; this risks blank or delayed first paint and conflicts with content-visible-without-script guidance. | App boot | **Critical** | Remove gate or make content render immediately; keep a non-blocking canvas fallback and announce only meaningful loading state. Add error boundary/retry for WebGL/chat. | `apps/web/src/app/App.tsx`, `apps/web/src/shared/ui/Preloader/*` |
| 2 | Dark-mode text uses `rgba(255,255,255,.7)` and multiple translucent/glass layers without a measured contrast check; light mode uses lavender background and is outside Black Spectrum's pure-black primary direction. | Global tokens, nav, sections | **High** | Measure every text/control pair at 4.5:1; use `#bdb8c0`/`#fff` tokens. Keep light mode only if intentionally supported, with documented token parity; otherwise make dark mode the sole shipped mode. | `apps/web/src/app/styles/global.css`, `apps/web/src/shared/theme/*` |
| 3 | Fixed/interactive controls are not consistently 44px: icon/robot and theme toggle styles are smaller on desktop/mobile, and navbar has no mobile menu path. | Navbar, theme toggle, robot | **High** | Enforce `min-width/min-height:44px` on all touch controls, 8px separation, and a keyboard-operable collapsed menu below 810px with `aria-expanded`, focus return, and Escape close. | `apps/web/src/widgets/navbar/*`, `apps/web/src/features/theme-toggle/*`, `apps/web/src/widgets/hero/ui/RobotFace.*` |
| 4 | Focus-visible styling is absent/inconsistent; global rules only style hover/transform. Keyboard users cannot reliably see current focus against black/glass surfaces. | All links/buttons | **High** | Add one tokenized 2px focus ring with 2px offset for links, buttons, theme toggle, robot, and chat controls; verify focus is not obscured by fixed/overlay elements. | `apps/web/src/app/styles/global.css`, component CSS files |
| 5 | Semantic heading hierarchy is broken in career content: `h4`/`h5` appear under section headings without an `h3`, and the hero section is labelled but has no explicit heading association. | Career and hero | **High** | Use sequential headings (`h2 > h3`), `aria-labelledby` on sections, and landmark structure (`header/nav/main/footer`) without using headings as styling hooks. | `apps/web/src/widgets/career/ui/Career.tsx`, `apps/web/src/widgets/hero/ui/Hero.tsx`, `apps/web/src/pages/home/ui/HomePage.tsx` |
| 6 | Global `overflow-x:hidden`, `width:100vw`, and multiple `height:100vh` containers conceal overflow and can create mobile clipping/scroll bugs; they also violate robust responsive guidance. | Global/App CSS | **High** | Replace with `overflow-x:clip`, `width:100%`, `min-height:100dvh`; test long copy, zoom, 320px, and keyboard focus without hiding content. | `apps/web/src/app/styles/global.css`, `apps/web/src/app/styles/App.css` |
| 7 | Motion is excessive/continuous (ambient sparkle/logo gradient, particle effects, smooth-scroll, WebGL) and reduced-motion handling is not evident in reviewed global/component styles. | Navbar, hero, transitions | **High** | Gate decorative and WebGL animation behind `prefers-reduced-motion`; settle canvas to a still; avoid smooth-scroll; retain only purposeful hover/press feedback. | `apps/web/src/app/styles/global.css`, `apps/web/src/widgets/navbar/*`, `apps/web/src/widgets/hero/lib/*`, `apps/web/src/shared/ui/PixelTransition/*` |
| 8 | Gradients and colors contradict Black Spectrum: animated logo gradient, orange/lime/purple variables, and gradient/radial button backgrounds appear outside allowed hero capsules/spotlight cards. | Navbar/button/global tokens | **Medium** | Remove non-capsule gradients and arbitrary orange/purple tokens; map accents to documented spectrum tokens and keep standard controls flat. | `apps/web/src/app/styles/global.css`, `apps/web/src/widgets/navbar/ui/Navbar.tsx` |
| 9 | Primary CTA intent is duplicated and unclear: navbar says “Let's talk,” contact says “Say Hello,” while several social links compete as equal actions. | Navbar/contact | **Medium** | Choose one primary contact CTA and repeat its exact label only where useful; make social links secondary and visibly distinct. | `apps/web/src/widgets/navbar/*`, `apps/web/src/widgets/contact/*` |
| 10 | State coverage is incomplete: no visible empty state for absent chat/history, no robust WebGL failure fallback, and contact/chat errors are not clearly inline with recovery. | Chat, hero, contact | **Medium** | Add explicit loading, empty, error, retry, and success states; keep all states accessible to screen readers and stable in layout. | `apps/web/src/features/chat/*`, `apps/web/src/widgets/hero/*`, `apps/web/src/widgets/contact/*` |
| 11 | Performance risk: multiple Three/WebGL scene modules, large effect code, and canvas work mount at initial load; no evidence of reserved canvas sizing or reduced DPR/context budget. | Hero canvas and scene modules | **Medium** | Reserve canvas dimensions, cap DPR, lazy-mount below-fold effects, provide poster/still fallback, and verify LCP/CLS/WebGL context count with production build tooling. | `apps/web/src/widgets/hero/lib/*`, `apps/web/src/widgets/hero/ui/Hero.css` |
| 12 | Responsive behavior is unverified at requested widths. Current CSS has desktop padding (`60px`), fixed viewport sizing, and no documented 2560 behavior; mobile clipping is likely where nav/robot/canvas compete. | Global/layout and all sections | **Medium** | Capture and inspect 320/390/768/1280/1920/2560; use one-column mobile layout, safe-area padding, stable canvas aspect ratio, and readable text measure. | `apps/web/src/app/styles/*`, widget CSS files |

## Viewport audit matrix

| Width | Observed / verified | Risk |
|---:|---|---|
| 390 | Source review: desktop navbar padding and viewport-sized hero require mobile verification; 44px/focus/menu requirements not met by evidence. | High: clipping and inaccessible controls likely. |
| 768 | Source review: no tablet breakpoint/menu implementation found in inspected navbar; effects compete for constrained width. | High. |
| 1280 | Live accessibility snapshot and screenshot verified. Document height was 5,224px; top-level landmarks expose hero/manifesto/career but no clear footer landmark. | Medium-high: long page and CTA hierarchy need validation. |
| 1920 | Not live-resized in this session; CSS uses `100vw` and no max-width container evidence. | Medium: oversized composition and growing gutters risk. |
| 320 / 2560 | Checklist requirement only; not live-captured. | High until tested. |

## Verification evidence

- Live accessibility snapshot: page title `Muhammed Naseeb (Naseeb Nex) | AI Engineer`; controls/landmarks inspected at 1280 CSS px.
- Verified screenshots: `docs/audit-shots/live-default.png` (1280×633 viewport, top, artifact verified) and `docs/audit-shots/live-bottom.png` (1280×633 viewport at scrollY 4200, artifact verified).
- Attempted Playwright captures at 390×844, 768×1024, 1280×800, and 1920×1080 against existing server. Screenshot capture timed out while WebGL was active, so those four are not claimed as saved evidence; this itself supports finding 11. No dev server was started.
- Static checks: read `apps/web/src/app/App.tsx`, `HomePage.tsx`, `global.css`, `App.css`, navbar, hero, career, theme, chat, and contact sources. No app UI files were changed in this audit.

## Acceptance order

Fix ranks 1-7 first, then re-run contrast, keyboard/focus, reduced-motion, and viewport screenshots. Re-measure CLS/LCP and WebGL contexts after canvas fallback/lazy-mount work; only then tune Black Spectrum accents and CTA hierarchy.
