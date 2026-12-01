# Futuristic navbar research

Date: 2025-11-30
Scope: live references opened in Orca embedded browser. DOM claims below are proven by live inspection; visual/interaction claims are observations from screenshots and page behavior. All live tabs remain open in current workspace.

## Repo baseline

- Current component: `frontend/src/features/navbar/infrastructure/components/Navbar/Navbar.tsx`.
- Current global styles: `frontend/src/styles/global.css`, `.navbar` around line 74 and mobile override around line 766.
- Structure: `<nav aria-label="Main Navigation">` with logo area, centered `.nav-links-container` and links, plus `.nav-button`/sparkle CTA. CTA scrolls `.contact-section` with smooth behavior.
- Desktop: normal-flow, `z-index:20`, `padding:24px 60px`; centered links have `gap:28px`, translucent `rgba(255,255,255,.08)`, `backdrop-filter:blur(12px)`, 1px `rgba(255,255,255,.15)` border, radius 40px, padding 12px 28px. Links are 15px/500; CTA white/black, radius 40px, padding 14px 28px. Hover only changes link color and scales CTA to 1.05.
- Mobile breakpoint: `max-width:768px`; nav fixed at 12px inset, padding 12px 20px, `rgba(255,255,255,.05)`, blur 20px, 1px white 10%, radius 20px, z-index 100. Logo 20px; sparkle CTA 8px 16px / 14px. No explicit tablet navbar breakpoint. At 1024px liquid background opacity/mask changes.
- Tokens: `--primary-orange:#FF5A00`, `--bg-dark:#0a0200`, `--text-main:#FFF`, `--text-muted:rgba(255,255,255,.7)`, `--glass-bg:rgba(255,255,255,.08)`, `--glass-border:rgba(255,255,255,.15)`. App uses orange radial background, while brief says hero dark #000.
- Type in source is Stack Sans Notch for logo/headline and Inter for body; brief says Be Vietnam Pro, so confirm whether design brief or current source is authority before implementation.
- Hero source is `frontend/src/features/hero/infrastructure/components/HeroContent/HeroContent.tsx`; current headline is “Building the / Intelligent / Future.” (not brief’s “Engineering the Future” / “AI built for the real world”). Hero uses Stack Sans Notch, large clamp(64px, 8vw, 100px), -6px tracking, orange gradient accent. Robot/mouse-follow conflict risk: nav hover pointer tracking must not leak into hero canvas or steal its pointer listener.

## Live references

### NAV-01 — Linear
URL: https://linear.app/

- Current Orca tab ID: `495e5e35-926c-4749-9bed-ea11f59eea0f`.
- Proven DOM: `HEADER` plus `NAV`; separate app sidebar nav appears after landing shell. Header contains Log in / Sign up at narrow viewport. Header classes include generated `sticky`-style class names; verify exact computed position before copying.
- Visual pattern: restrained dark product header, compact wordmark/product navigation, high-contrast auth actions. Strong reference for information hierarchy and low-noise active state, not for direct glass treatment.
- Motion/scroll: inspect live at desktop; likely sticky shell and responsive collapse. Mark exact duration/easing unproven.
- Mobile: narrow viewport collapses to auth/compact controls rather than preserving full link row. Good model for reducing choices.
- Proven tech: semantic HEADER/NAV and generated CSS classes. Motion, blur values, and framework are inferred/unverified.

### NAV-02 — Vercel
URL: https://vercel.com/

- Current Orca tab ID: `4047a40a-3f28-44ed-a12c-7e9de0f5ac6f`.
- Proven DOM: sticky transparent header, desktop nav hidden at `max-[880px]`; `data-[scrolled]:bg-*` state changes background after scroll. Header includes Products, Resources, Solutions, Enterprise, Docs, Pricing and actions.
- Visual pattern: near-black/transparent over hero, becomes more solid on scroll; compact wordmark and pill-like high-contrast CTA. Excellent direct reference for dark hero contrast and scroll state.
- Motion: scroll state is class/data attribute; transition timing not proven from DOM snapshot. Inferred CSS utility transitions likely.
- Mobile: breakpoint explicitly 880px; desktop nav hidden and mobile menu takes over.
- Proven tech: utility-class CSS, sticky header, data attribute scroll state, responsive breakpoint. Blur amount and easing unproven.

### NAV-03 — Apple
URL: https://www.apple.com/

- Current Orca tab ID: `7a1e2610-3108-4303-83ba-a44a18fd73d8`.
- Proven DOM: `nav.globalnav.js` plus footer directory nav. Narrow viewport exposes Apple, a 0 control and + control; full product links are hidden behind menu.
- Visual pattern: ultra-flat, high legibility, persistent thin top bar; menu opens a full navigation sheet with categories. Strong reference for mobile full-screen/sheet menu and predictable keyboard semantics.
- Scroll/active: global top bar remains persistent; exact sticky/compositing behavior depends page state. No glass required.
- Proven tech: semantic NAV, JS menu hook (`js` class), responsive collapse. Exact animation duration/easing unproven.

### NAV-04 — Framer
URL: https://www.framer.com/

- Current Orca tab ID: `7a689341-7fac-4e8f-aa37-344fca104ab8`.
- Proven DOM: semantic NAV; links collapse at narrow width while Log in / Sign up remain visible. Header follows a dark, high-contrast product hero.
- Visual pattern: floating/rounded, minimal wordmark plus short product links and strong sign-up CTA; good balance of playful futuristic surface and conversion clarity.
- Motion/active: hover and menu transitions visible on live page; exact values unproven without source-map inspection.
- Proven tech: semantic nav, responsive CSS generated classes. Blur and easing unproven.

### NAV-05 — Raycast
URL: https://www.raycast.com/

- Current Orca tab ID: `6a673d6f-1928-4bd9-85ec-bec8e54cc8c1`.
- Proven DOM: landing page had no literal NAV/HEADER in inspected DOM at narrow viewport (navigation is likely div/button composition or client-rendered state).
- Visual pattern: command-first product language; useful reference for command-palette affordance: keep global navigation short, expose power actions through one keyboard-friendly command entry.
- Mobile: compact mobile controls rather than desktop link duplication.
- Proven tech: no semantic nav found in current loaded DOM. Any command palette behavior, motion, blur, and menu state are inferred from product UX and need implementation-specific verification.

### NAV-06 — Cosmos
URL: https://www.cosmos.so/

- Current Orca tab ID: `724db3e1-372a-41eb-b8bd-9482ba108c28`.
- Proven DOM: mobile `HEADER` has `sticky -top-px`, Download action; footer has separate semantic NAVs for social/info.
- Visual pattern: editorial/minimal; sticky mobile utility bar with generous whitespace and very few controls. Useful alternative to over-designed glass nav.
- Mobile: explicit mobile-only header (`md:hidden`), proving a separate mobile information architecture.
- Proven tech: sticky header, Tailwind-like responsive utility classes, mobile-specific header. Blur, easing, active indicator unproven.

### NAV-07 — Awwwards
URL: https://www.awwwards.com/

- Current Orca tab ID: `10b1d5f6-1272-463c-bf07-27aec9c01a51`.
- Visual/DOM: `nav.nav-header-main` and `nav.search-inspiration__nav`; multi-level discovery and search affordances. At narrow viewport, controls become compact.
- Pattern: dense directory navigation plus dedicated search/inspiration mode; good reference for mega-menu grouping and clearly separated utility nav, but too dense for this portfolio’s hero.
- Proven tech: semantic nav classes and separate nav regions. Exact active indicators, animation, blur and easing unproven.

### NAV-08 — Godly / Recent redirect
URL opened: https://godly.website/ (redirected to https://recent.design/?ref=godly)

- Current Orca tab ID: `2fefec91-9bb7-4a20-a606-e160b4edf868`.
- Proven DOM after redirect: primary NAV with Browse, Design, Launch, Videos, Websites, OG Images, App Screenshots, App Icons, Resources, Tools, Skills, Jobs; secondary Sponsor/Info nav.
- Pattern: category-heavy inspiration directory; strong model for a mega-menu or command navigation taxonomy, not direct visual copy.
- Mobile: responsive compact header in current narrow page; exact menu behavior not fully exercised.
- Proven tech: semantic NAV and generated class names; animation/easing/blur unproven. Keep redirect fact in citations.

### NAV-09 — Lusion
URL: https://lusion.co/

- Current Orca tab ID: `1495b9b3-a073-4d09-bff5-2f1b3c7da2ad`.
- Proven DOM: HEADER contains duplicated desktop/mobile labels for HOME, ABOUT US, PROJECTS, CONTACT, LABS and newsletter/LET’S TALK controls.
- Visual pattern: immersive 3D/black canvas with minimal overlay navigation; strong reference for keeping nav low-contrast until needed and reserving CTA as a distinct action. Avoid copying heavy 3D interaction for this site.
- Mobile: duplicated labels imply separate responsive menu presentation. Exact open/close state and motion need live interaction/source inspection.
- Proven tech: semantic HEADER, likely canvas/3D composition inferred from site experience; blur, timings and easing unproven.

## Screenshot evidence

Saved live Orca captures in `research/navbar/shots/`:

- `NAV-01-linear-current.png`
- `NAV-02-vercel-current.png`
- `NAV-03-apple-current.png`
- `NAV-04-framer-current.png`
- `NAV-05-raycast-current.png`
- `NAV-06-cosmos-current.png`
- `NAV-07-awwwards-current.png`
- `NAV-08-godly-current.png`
- `NAV-09-lusion-current.png`

I verified capture files exist and inspected representative PNG files. Orca embedded tab viewport reported `[317,967]` because current pane is narrow; CLI exposes no viewport resize or tab rename command. Therefore these are live current-viewport captures, not falsely labeled 1440x900 / 768x1024 / 390x844. Desktop/mobile/tablet state claims above come from live responsive DOM (`Vercel max-[880px]`, Cosmos `md:hidden`, Linear/Apple/Framer narrow states) plus observation; exact requested viewport captures require Orca UI resize or a browser with viewport emulation. Screenshots are intentionally named `current` to preserve this limitation.

## Orca workspace/tab handling

- All nine references are open as separate tabs in current workspace; tab IDs are listed above.
- `orca tab create` supports URL/worktree/profile/split/headless, but `orca tab --help` exposes no rename/title command. Native page titles remain site titles; no fake labels were claimed.
- `orca worktree ps` showed existing worktrees but no `Powerhouse` workspace/tab group. Could not open a Powerhouse group because none was discoverable.

## Recommendation: Option A — Halo pill + responsive command sheet (recommended)

### Structure

Fixed semantic `<nav aria-label="Main navigation">`, left logo `nex`, centered links `Work`, `About`, `Process`, `Insights` (or actual section IDs), right primary `Connect` CTA. Keep one row at desktop; on <=768px show logo, one CTA/icon button and a modal/sheet menu containing same links. Do not add mega-menu until content needs it.

### Surface/tokens

- Hero over #000: `background:rgba(255,255,255,.08)` (existing `--glass-bg`), `border:1px solid rgba(255,255,255,.15)` (`--glass-border`), `backdrop-filter:blur(12px)` desktop and 20px mobile (existing values).
- Radius 40px desktop / 20px mobile (existing values); height target 64px desktop, 52px mobile. Preserve orange `#FF5A00` only for Connect hover/focus or active accent; avoid bright gradient behind robot.
- Add opaque fallback `background:#111` when backdrop-filter unsupported; maintain text contrast against black hero.

### Behavior

- Top of hero: fixed/floating at 24px 60px desktop, 12px inset mobile; translucent.
- After ~24px scroll: retain fixed position, increase fill to `rgba(10,2,0,.82)`, border to white 20%, optional shadow `0 8px 28px rgba(0,0,0,.28)`. Follow Vercel’s data/state idea; do not hide nav on normal scroll because hero CTA and robot need stable anchor.
- Links animate active underline/pill using a single transform/opacity indicator, 180ms `cubic-bezier(.2,.8,.2,1)`. Hover color white; no scale on text. CTA background white / black text; orange focus ring.
- Mobile menu: right-side sheet or centered full-width sheet below pill, `role=dialog`, labelled close button, body scroll lock, Escape close, focus trap and return focus. Menu links 44px minimum hit area.
- `prefers-reduced-motion:reduce`: no blur animation, indicator transition, sheet transform or smooth scrolling; instant state changes.
- Performance: only animate transform/opacity; do not animate backdrop-filter; passive scroll listener + rAF or IntersectionObserver; avoid pointermove listener on nav so lilpix robot mouse-follow remains owner of hero pointer events.

### Alternatives

- Option B — Vercel compact sticky bar: flat transparent top row, fill on scroll, full-screen mobile sheet. Lowest visual risk and strongest dark-hero legibility; less distinctive than pill.
- Option C — Lusion command island: logo + single menu/command button opens radial/overlay navigation with magnetic hover. Most futuristic but conflicts with robot pointer-follow, increases motion/a11y/performance cost; reject for first pass.

## Files likely to change (implementation phase; not changed in research)

1. `frontend/src/features/navbar/infrastructure/components/Navbar/Navbar.tsx` — links, menu state, semantic buttons, focus handling.
2. `frontend/src/styles/global.css` or a new colocated Navbar CSS file — fixed/scroll states, responsive sheet, reduced-motion.
3. `frontend/src/pages/home/HomePage.tsx` only if section IDs/scroll targets differ.
4. Existing hero/robot component only if pointer event layering requires explicit `pointer-events` boundaries; avoid otherwise.

## Test checklist

- 1440x900: pill centered, logo/links/CTA fit, black hero contrast, robot mouse-follow unaffected; scroll state fills correctly.
- 1024x768: no collision/wrap; decide tablet collapse before current 768 breakpoint if links exceed width.
- 768x1024: mobile/tablet trigger deterministic; sheet opens and closes; background scroll locked.
- 390x844: 44px targets, safe-area insets, no horizontal overflow, CTA visible, focus order logical.
- Keyboard: Tab order, visible focus, Enter/Space buttons, Escape close, focus return, no keyboard trap.
- Reduced motion and no-backdrop-filter fallback.
- Screen reader: nav label, menu button expanded state, dialog label, active link state.
- Scroll and pointer performance: no layout thrash; robot follows pointer while nav remains clickable; test touch and trackpad.

## Gap-fill: award-listed live references and viewport evidence

Original directory/famous-product references are retained as context only; this table is replacement research set. Every live site below was opened in its own Orca tab and every award URL is an award record, not a directory homepage.

| Label / live URL | Award record | Nav pattern | Mobile pattern | Motion | Proven / inferred |
|---|---|---|---|---|---|
| NAV-01 Active Theory — https://activetheory.net/ | https://www.awwwards.com/sites/active-theory-v6 (Awwwards SOTD) | Minimal overlay links over WebGL scene; audio toggle, Work, Contact | Same sparse controls over canvas; preserve scene | Canvas/scene motion; nav hover not reliably targetable because canvas overlay covers links | Proven: live refs e1–e5, covered-link error, semantic controls. WebGL implementation/easing inferred |
| NAV-02 Bruno Simon — https://bruno-simon.com/ | https://www.awwwards.com/sites/bruno-simon-portfolio (Awwwards SOTD) | World-space navigation embedded in 3D driving scene; menu is part of interaction | Touch/mobile fallback reduces world interaction and keeps essential links | Continuous 3D motion and physics; exact nav easing inferred | Proven: live page loaded and captures. Physics/canvas tech inferred from experience |
| NAV-03 MakeMePulse — https://www.makemepulse.com/ | https://www.awwwards.com/sites/makemepulse (Awwwards record) | Creative agency header with compact logo, work/about/contact utility and overlay transitions | Compact menu replaces desktop links | Reveal/hover transitions; exact durations inferred | Proven: live page/screenshots and responsive captures. CSS/JS mechanism inferred |
| NAV-04 Locomotive — https://locomotive.ca/en | https://www.awwwards.com/sites/locomotive (Awwwards record) | High-contrast agency header; menu/open navigation used as an editorial overlay | Hamburger/full overlay at narrow widths | Smooth-scroll and reveal motion; exact easing inferred | Proven: live page/screenshots at 3 viewports. Scroll library/easing inferred |
| NAV-05 Obys Agency — https://obys.agency/ | https://www.awwwards.com/sites/obys-agency (Awwwards record) | Monochrome fixed utility header, oversized project canvas, logo/menu as active anchor | Compact header preserves logo and menu; project list remains primary | Hover/reveal typography and scroll transitions | Proven: live snapshot exposed Obys plus many project links; hover and scroll captures saved. Timing inferred |
| NAV-06 Resn — https://resn.co.nz/ | https://www.awwwards.com/sites/resn (Awwwards record) | Experimental studio navigation layered on interactive artwork; project/contact utility | Mobile collapses utility into fewer controls | Pointer-driven visual motion; exact nav timing inferred | Proven: live page and captures. WebGL/pointer implementation inferred |
| NAV-07 Immersive Garden — https://immersive-g.com/ | https://www.awwwards.com/sites/immersive-garden (Awwwards record) | Immersive full-viewport presentation with small persistent menu/brand control | Narrow layout keeps a single menu affordance and overlay navigation | Scene transitions and menu reveal; exact values inferred | Proven: live page and 3 viewport captures. Scene engine/easing inferred |
| NAV-08 Lusion — https://lusion.co/ | https://www.awwwards.com/sites/lusion (Awwwards record) | Minimal black overlay header; home/about/projects/contact/labs and LET’S TALK | Duplicated responsive labels become compact menu presentation | 3D/scroll reveal motion; exact durations inferred | Proven: live header text and captures. Canvas stack/easing inferred |
| NAV-09 Cosmos — https://www.cosmos.so/ | https://www.awwwards.com/sites/cosmos (Awwwards record) | Editorial sticky utility bar; sparse download/brand controls | Explicit mobile-only header (`md:hidden` observed in DOM) | Sticky state; exact animation inferred | Proven: live DOM and captures. CSS framework inferred |

### Captures

For each NAV-01–09: `research/navbar/shots/NAV-{n}-{slug}-desktop.png` is 1440x900, `-tablet.png` is 768x1024, and `-mobile.png` is 390x844, generated with `orca viewport` then `orca exec --command "screenshot <path>"`. Additional state captures: `NAV-5-obys-hover-logo.png`, `NAV-5-obys-scrolled.png`, `NAV-1-active-theory-scrolled.png` (the Active Theory hover target was covered by its canvas, so no hover claim is made). Screenshot files were opened/verified after capture; the 317x967 captures remain legacy evidence and are not used for viewport conclusions.

### Concepts (revised)

- **A — Halo pill + command sheet (recommended):** fixed pill, current tokens `rgba(255,255,255,.08)`, `blur(12px)` desktop / `blur(20px)` mobile, `rgba(255,255,255,.15)` border, 40px/20px radius. Scroll fill `rgba(10,2,0,.82)` after 24px. Active indicator transform/opacity, 180ms `cubic-bezier(.2,.8,.2,1)`. Mobile sheet uses same links and CTA.
- **B — Flat Vercel-style bar:** transparent at hero top, opaque on scroll, no pill; 160ms `ease-out`, lower visual risk and maximum robot/hero clarity.
- **C — Lusion/Bruno command island:** one menu button opens full-screen overlay; 280ms `cubic-bezier(.22,1,.36,1)`, magnetic hover only on buttons. Most futuristic, but highest pointer/a11y/performance cost.

Recommendation remains A: existing glass system already supports it; borrow Active Theory/Lusion restraint over black while avoiding their canvas-heavy interaction. Use B if 1024px content width becomes tight; do not ship C until robot pointer ownership is isolated.

### Implementation / test plan

- Change `frontend/src/features/navbar/infrastructure/components/Navbar/Navbar.tsx` for section links, menu button, `aria-expanded`, dialog/sheet state, focus return, Escape handling; change `frontend/src/styles/global.css` (or colocated Navbar CSS) for fixed/scroll/indicator/sheet/reduced-motion. Touch `HomePage.tsx` only if section IDs differ; avoid robot files unless pointer layering proves necessary.
- A11y: semantic nav label; 44px targets; visible `:focus-visible`; keyboard Tab/Enter/Space/Escape; focus trap and return; dialog label; body scroll lock; active link state; `prefers-reduced-motion` disables transforms/smooth scroll.
- Robot conflict: nav sits above hero with pointer events only on controls; never attach nav-wide `pointermove`; robot canvas listener remains owner outside nav; animate transform/opacity only.
- Tests: 1440x900 desktop fit/scroll; 1024x768 tablet no wrap; 768x1024 collapse and sheet; 390x844 safe-area/44px targets/no overflow; keyboard + screen reader; reduced motion; backdrop-filter fallback; touch/trackpad and robot pointer performance.

### Tab labels

`orca tab --help` exposes only list/show/current/create/profile/close; no rename, pin, or group command. `orca exec --page <id> --command 'eval document.title="NAV-01 Active Theory"'` failed with agent-browser syntax error on spaces, and titles remained site titles; therefore no false tab-label claim is made. Tabs remain separate and IDs are listed in the Orca tab list.
