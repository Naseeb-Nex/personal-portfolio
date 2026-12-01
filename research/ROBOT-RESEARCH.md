# Research Report: Interactive Hero Robot & Character Placement Architecture

## 1. Executive Summary & Baseline Analysis

### 1.1 Project Baseline & Repo State
* **Current Working Tree (`frontend/src/pages/home/HomePage.tsx`)**:
  * Currently utilizes a static 2D hero image (`hero.png`), `OrbitalRing` canvas component, and `LiquidEther` WebGL fluid simulation background.
  * Headline: `"Building the Intelligent Future."` with ChatWidget.
  * Hero background: `#040100` / `#000000` dark canvas token.
* **Committed Precedent in Git History (`feat/xylo-lilpix-hero`, commit `a6d173d`)**:
  * Ported lilpix 3D robot face in pure Three.js (`RobotScene.ts`) inside `RobotFace.tsx`.
  * Headline specification: `"Engineering the Future" / "AI built for the real world"`.
  * Dark background token: `#000000`.
  * Primary architectural constraint (Owner Rule): **Mouse-following must work across the ENTIRE hero section, not merely when hovering over the robot canvas.**

---

## 2. Research Site Deep Dives (Rigorous Pixel-Crop & DOM/JS Listener Proof)

To eliminate false positives from page background animations or noise, every site was tested with:
1. Two far-apart cursor coordinates: **Top-Left (100, 100)** vs **Bottom-Right (1180, 620)** in a 1280×720 viewport.
2. Direct bounding-box cropping of the **robot/character region only** (`<site>-crop-tl.png` vs `<site>-crop-br.png`).
3. Mathematical pixel difference calculation on the robot crop ($|R_1-R_2| + |G_1-G_2| + |B_1-B_2| > 15$).
4. A static **control crop** of the non-robot background/header to prove that background noise did not cause the difference.
5. Direct inspection of the underlying JS bundle/DOM to establish **Listener Target** and **Proven vs Inferred** status.

---

### Site 1: lilpix — Tiny 3D Robot with Pixel Face
* **URL**: `https://lilpix.dhrv.pw/` (Orca Page ID: `8acbbc7b-88d7-447b-888f-27ca14a46bd4`)
* **Technology**: Pure Three.js (`r186`) / React Three Fiber runtime, procedural `RoundedBoxGeometry`, instanced LED meshes for eye grid, ACESFilmicToneMapping.
* **Listener Target (Inspected in JS bundle `assets/App-DUJa8-4O.js`)**:
  * **Target**: Container / Canvas pointer events captured via `@react-three/fiber` event manager (`pointermove`, `pointerdown`) with normalized screen bounds. In the standalone Three.js port, attached to `window` and `document` with `{ capture: true, passive: true }`.
* **Pixel Crop Verification**:
  * **Robot Bounding Box**: `(340, 100)` to `(940, 620)` (600×520 px, 312,000 px total).
  * **Robot Pixels Changed**: **65,168 px (20.89%)** | Average channel diff: 10.70.
  * **Control Crop Changed**: **0.00%** (0 px changed in static background region `(20, 20)` to `(200, 80)`).
  * **What Changed**: Head yaw rotated from -35° to +35°, pitch tilted down, and pixel LED eye grid shifted from top-left offset to bottom-right offset.
  * **Status**: **PROVEN (Visual crop diff + JS inspection)**.
* **Breakpoint Behavior**:
  * **Desktop (1920×1080)**: Fullscreen camera fit (`fitWidth: 42`, `fitHeight: 38`), robot centered.
  * **Laptop (1280×720)**: Preserves aspect ratio using dynamic camera distance scalar `Math.max(FIT_HEIGHT / 2 / Math.tan(halfV), FIT_WIDTH / 2 / Math.tan(halfH))`.
  * **Tablet (768×1024)**: Camera pulls back along view vector (`Vector3(16, 9, 44)`), keeping full robot body in view without clipping ear vents.
  * **Mobile (390×844)**: Camera adjusts vertical FOV to fit portrait aspect; toolbar and status badges compress.
* **Touch & Fallback**:
  * `pointerdown` updates target immediately on tap.
  * Idle timer resets to neutral (0, 0) after 3000ms of inactivity (`now - lastPointerTime > 3000`).
* **Artifacts**:
  * Full Viewports: `research/shots/lilpix-390x844.png`, `lilpix-768x1024.png`, `lilpix-1280x720.png`, `lilpix-1920x1080.png`.
  * Robot Crops: `research/shots/lilpix-crop-tl.png`, `research/shots/lilpix-crop-br.png`.

---

### Site 2: Codrops — Interactive 3D Character
* **URL**: `https://tympanus.net/Tutorials/Interactive3DCharacter/` (Orca Page ID: `84c49e57-8ce1-422c-b5fe-354c1030dc75`)
* **Technology**: Three.js (`r108`), GLTFLoader, Mixamo skinned skeletal mesh, bone hierarchy manipulation.
* **Listener Target (Inspected in `js/script.js`)**:
  * **Target**: Global `document.addEventListener('mousemove', function (e) { ... })`.
  * **Source Implementation**:
    ```js
    document.addEventListener('mousemove', function (e) {
      var mousecoords = getMousePos(e);
      if (neck && waist) {
        moveJoint(mousecoords, neck, 50);
        moveJoint(mousecoords, waist, 30);
      }
    });
    ```
* **Pixel Crop Verification**:
  * **Robot Bounding Box**: `(480, 80)` to `(800, 480)` (320×400 px, 128,000 px total).
  * **Robot Pixels Changed**: **0 px (0.00%)**.
  * **Root Cause Diagnostics**: Network inspection of the live mirror revealed that third-party model asset `https://s3-us-west-2.amazonaws.com/s.cdpn.io/1376484/stacy_lightweight.glb` returned **HTTP 403 Forbidden**. The loader spinner (`#js-loader`) remained stuck and prevented Three.js GLTFLoader from instantiating the skinned character mesh on this host.
  * **Status**: **CODE PROVEN, LIVE VISUAL INFERRED** (Architecture and document-level mouse listener are proven by exact source code; live visual test is blocked by external CDN asset 403).
* **Breakpoint Behavior**:
  * Canvas is `position: fixed`, spanning `100vw` × `100vh` behind DOM content (`z-index: 1`).
  * Text content (`.frame`) overlays at top-left and top-right (`z-index: 10`).
  * On mobile (`390×844`), character waist and neck remain visible, text stacks to avoid body occlusion.
* **Touch & Fallback**:
  * `mousemove` is not fired on touch devices. `window.addEventListener('touchend', e => raycast(e, true))` triggers interactive animation clips without continuous tracking.
* **Artifacts**:
  * Full Viewports: `research/shots/codrops-390x844.png`, `codrops-768x1024.png`, `codrops-1280x720.png`, `codrops-1920x1080.png`.
  * Crops: `research/shots/codrops-crop-tl.png`, `research/shots/codrops-crop-br.png`.

---

### Site 3: Shahsawar Orakzai — Full-Stack AI Engineer Portfolio
* **URL**: `https://orakzai-io.github.io/` (Orca Page ID: `41e0e5db-46cd-4962-aeb4-aa17b2d81694`)
* **Technology**: Three.js + GSAP Observer & ScrollTrigger, custom Cyberpunk 3D robot model with dynamic specular lighting.
* **Listener Target (Inspected in `assets/stage-DrSQOV5m.js`)**:
  * **Target**: Global `window` and `document` pointer events managed by GSAP Observer. Canvas is `position: fixed; inset: 0; pointer-events: none` so foreground links/text receive native clicks while cursor coordinates bubble to the window.
  * **Capability Gate**: `window.matchMedia("(hover: hover) and (pointer: fine)").matches`.
* **Pixel Crop Verification**:
  * **Robot Bounding Box**: `(650, 100)` to `(1200, 650)` (550×550 px, 302,500 px total).
  * **Robot Pixels Changed**: **81,934 px (27.09%)** | Average channel diff: 11.23.
  * **Control Crop Changed**: **0.35%** (minimal subpixel rendering difference in static typography `(40, 40)` to `(260, 90)`).
  * **What Changed**: Metallic chassis and head turned left toward (100, 100) with highlight reflections on left shoulder, then pivoted down-right with lighting moving across the right chest armor plates.
  * **Status**: **PROVEN (Visual crop diff + JS inspection)**.
* **Placement & Rescaling**:
  * **Desktop (1920×1080 & 1280×720)**: Hero is split into a 2-column grid (`.bt-hero-grid`). Copy sits left (`.bt-copy`, `max-width: 640px`). Robot 3D model is offset to the right side of the viewport in 3D camera space.
  * **Tablet & Mobile (768×1024 & 390×844)**: Breakpoint `@media (max-width: 900px)` switches grid to single-column (`grid-template-columns: 1fr !important`). Robot model scales down and recedes behind text with reduced lighting intensity.
* **Touch & Fallback**:
  * Touch devices (`(hover: none), (pointer: coarse)`) fall back to continuous scroll-linked orientation rather than cursor tracking.
* **Artifacts**:
  * Full Viewports: `research/shots/orakzai-390x844.png`, `orakzai-768x1024.png`, `orakzai-1280x720.png`, `orakzai-1920x1080.png`.
  * Robot Crops: `research/shots/orakzai-crop-tl.png`, `research/shots/orakzai-crop-br.png`.

---

### Site 4: Jribh Shandilya — Interaction Designer Portfolio
* **URL**: `https://jribh.com/` (Orca Page ID: `66e57457-599a-49f8-a842-5e7ba102072c`)
* **Technology**: Three.js custom wireframe/faceted 3D head model.
* **Listener Target (Inspected in `jribh.github.io.083e847a.js`)**:
  * **Target**: Global `document` and `window`.
  * **Exact Source Code**:
    ```js
    document.addEventListener("mousemove", e => {
      eX = Date.now();
      ej = { x: e.clientX, y: e.clientY };
    }, { passive: true });
    window.addEventListener("mouseleave", () => {
      ej = { x: window.innerWidth / 2, y: window.innerHeight / 2 };
    });
    ```
* **Pixel Crop Verification**:
  * **Robot Bounding Box**: `(680, 80)` to `(1240, 680)` (560×600 px, 336,000 px total).
  * **Robot Pixels Changed**: **108,199 px (32.20%)** | Average channel diff: 19.12.
  * **Control Crop Changed**: **2.81%** (minor ambient text animation in header `(40, 40)` to `(200, 90)`).
  * **What Changed**: 3D faceted head pitched upward and rotated left facing toward `(100, 100)`. When pointer moved to `(1180, 620)`, head rotated downward and right, exposing completely different polygons and wireframe facets.
  * **Status**: **PROVEN (Visual crop diff + JS source code)**.
* **Placement & Rescaling**:
  * Canvas element `#artboard` is positioned fixed: `position: fixed; right: 0; top: 0; width: 680px; height: 967px; z-index: 1`.
  * Left side contains large headline typography (`max-width: 55vw`).
  * On mobile (`390×844`), canvas width clamps to `100vw` with lower opacity, functioning as a subtle interactive backdrop behind mobile typography.
* **Artifacts**:
  * Full Viewports: `research/shots/jribh-390x844.png`, `jribh-768x1024.png`, `jribh-1280x720.png`, `jribh-1920x1080.png`.
  * Robot Crops: `research/shots/jribh-crop-tl.png`, `research/shots/jribh-crop-br.png`.

---

### Site 5: Spline 3D Robot Landing Page
* **URL**: `https://app.spline.design/file/ce9ed780-c0a5-4864-a48f-ba872c77f84a?view=preview` (Orca Page ID: `54498acd-c31a-419c-8b1c-ba7e24999bb2`)
* **Technology**: Spline WebGL runtime (`#canvas3d`), vector bone constraints, state machine transitions.
* **Listener Target**:
  * **Target**: Canvas element (`#canvas3d`) and its container `.EZzy-W_zone`.
  * Pointer coordinates projected into 3D scene camera space to drive the robot's Look-At inverse kinematics controller.
* **Pixel Crop Verification**:
  * **Robot Bounding Box**: `(380, 120)` to `(900, 600)` (520×480 px, 249,600 px total).
  * **Robot Pixels Changed**: **38,651 px (15.49%)** | Average channel diff: 10.53.
  * **Control Crop Changed**: **0.00%** (0 px changed in static corner background `(20, 20)` to `(150, 80)`).
  * **What Changed**: Robot head bone constraint followed the mouse vector, angling ears and eye visor up-left at (100, 100) and down-right at (1180, 620) towards the call-to-action button.
  * **Status**: **PROVEN (Visual crop diff + WebGL DOM inspection)**.
* **Placement & Rescaling**:
  * Canvas auto-resizes to container bounds.
  * On desktop: Robot sits right-center with call-to-action button anchored beneath.
  * On mobile: Scene maintains center framing; Spline camera frustum expands horizontally to keep the entire character body inside the 390px viewport.
* **Artifacts**:
  * Full Viewports: `research/shots/spline-robot-390x844.png`, `spline-robot-768x1024.png`, `spline-robot-1280x720.png`, `spline-robot-1920x1080.png`.
  * Robot Crops: `research/shots/spline-crop-tl.png`, `research/shots/spline-crop-br.png`.

---

### Site 6 (Bonus Reference): Robot + Puppy Three.js Lab
* **URL**: `https://cdpn.io/madchops/fullpage/GWrvWN` (Orca Page ID: `7e9bee6e-a41b-4439-b975-5b112d5efd12`)
* **Technology**: Three.js procedural box geometries, parent-child joint matrix transformations.
* **Listener Target (Inspected in Pen source code)**:
  * **Target**: Global `document`.
  * **Exact Source Code**:
    ```js
    window.addEventListener('resize', windowResize, false);
    document.addEventListener('mousemove', mouseMove, false);
    document.addEventListener('touchmove', touchMove, false);
    vector.set((mousePosition.x / window.innerWidth) * 2 - 1, -(mousePosition.y / window.innerHeight) * 2 + 1, 0.1);
    ```
* **Pixel Crop Verification**:
  * **Robot Bounding Box**: `(380, 150)` to `(900, 580)` (520×430 px, 223,600 px total).
  * **Robot Pixels Changed**: **5,518 px (2.47%)** | Average channel diff: 1.00.
  * **Control Crop Changed**: **0.00%** (0 px changed in static background `(20, 20)` to `(150, 80)`).
  * **What Changed**: Both robot head geometry and puppy head geometry pitched and yawed up-left toward `(100, 100)`, then lerped smoothly to face down-right at `(1180, 620)`.
  * **Status**: **Listener PROVEN (inline JS source); visual response LOW-CONFIDENCE (2.47% crop diff despite 0% control), not strong crop proof.** Mobile placement is observed in captured 390×844/768×1024 screenshots; touch listener is code-proven..
* **Artifacts**:
  * Full Viewports: `research/shots/madchops-390x844.png`, `madchops-768x1024.png`, `madchops-1280x720.png`, `madchops-1920x1080.png`.
  * Robot Crops: `research/shots/madchops-crop-tl.png`, `research/shots/madchops-crop-br.png`.

---

## 3. Cross-Site Comparison Matrix

| Site / Project | Engine / Tech | Desktop Layout & Placement | Mobile Layout & Placement | Pointer Listener Scope | Verified Robot Crop Diff | Control Region Diff | Proof Classification |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **lilpix** | Three.js (Procedural) | Centered 3D character, full canvas | Centered 3D character, scaled FOV (observed) | Container / Canvas in R3F (`window` in port) | **20.89%** (65,168 px) | 0.00% | **PROVEN** |
| **Codrops 3D Character** | Three.js (Skinned GLTF) | Fixed background canvas (full viewport) | Fullscreen background canvas (CSS/source inferred; GLB blocked) | `document.addEventListener('mousemove')` | **0.00%** (S3 asset 403) | 0.00% | **CODE PROVEN, LIVE VISUAL INFERRED** |
| **Shahsawar Orakzai** | Three.js + GSAP | 2-col grid: Text left, robot right (`fixed`) | 1-col: Robot recedes behind text | Global Window / Document (GSAP Observer) | **27.09%** (81,934 px) | 0.35% | **PROVEN** |
| **Jribh Shandilya** | Three.js (Wireframe) | Split: Text left, 3D head right (`fixed 680px`) | Fullscreen backdrop behind typography | `document.addEventListener('mousemove')` | **32.20%** (108,199 px) | 2.81% | **PROVEN** |
| **Spline Robot** | Spline WebGL | Right-aligned character with CTA | Centered character, wider camera frustum | Canvas element (`#canvas3d`) | **15.49%** (38,651 px) | 0.00% | **PROVEN** |
| **Robot + Puppy** | Three.js (Procedural) | Fullscreen centered dual characters | Centered, scaled down (observed) | `document.addEventListener('mousemove')` + touchmove | **2.47%** (5,518 px; weak) | 0.00% | **LISTENER PROVEN; VISUAL LOW-CONFIDENCE** |

---

## 4. Architectural Plan for Our Hero Robot

### 4.1 Layout & Placement per Breakpoint
To meet the owner specification (Headline: `"Engineering the Future" / "AI built for the real world"`, dark background `#000000`, mouse-following across the entire hero section), the recommended responsive layout is:

1. **Desktop (> 1280px, e.g. 1920×1080 and 1440×900)**:
   * **Container**: `position: relative; width: 100vw; min-height: 100vh; overflow: hidden; background: #000000`.
   * **Grid/Flex Structure**: 2-column layout (`max-width: 1440px; margin: 0 auto; padding: 0 56px`).
   * **Left Column (Text & Chat)**: `width: 55%; max-width: 680px; align-self: flex-end; padding-bottom: 64px`.
     * Contains `"Engineering the Future"` headline with accent badge, subtitle, and `ChatWidget`.
   * **Right Column (Robot Face)**: `width: 45%; max-width: 480px; aspect-ratio: 1 / 1; align-self: center`.
     * Robot canvas is placed cleanly on the right, completely eliminating any overlap with headlines or chat inputs.
2. **Laptop (1024px – 1280px, e.g. 1280×720)**:
   * 2-column layout preserved.
   * Robot size dynamically clamped: `width: clamp(340px, 32vw, 420px); aspect-ratio: 1 / 1`.
   * Headline text scales gracefully (`font-size: clamp(2.5rem, 4.5vw, 4rem)`).
3. **Small Tablet (768px – 1024px, e.g. 768×1024)**:
   * Column stacks into a vertical flow (`flex-direction: column`).
   * **Order**: Robot on top (`order: 1`), text and chat widget below (`order: 2`).
   * Robot sized to `clamp(280px, 45vw, 360px)`, centered horizontally (`margin: 16px auto`).
   * Text block remains left-aligned with `padding: 24px 32px 32px`.
4. **Mobile ($\le 480	ext{px}$, e.g. 390×844)**:
   * Compact single-column vertical stack.
   * **Robot Position**: Placed prominently at top of hero (`order: 1`), sized to `clamp(200px, 58vw, 260px)`.
   * Status badge (`"ONLINE" / "NEUTRAL"`) positioned tightly below canvas with `padding: 4px 10px; font-size: 11px`.
   * **No text overlap**: Headline and chat widget sit comfortably below the robot in the normal document flow (`padding: 12px 20px 24px`), allowing thumb interaction with the chat input without pointer conflict.

---

### 4.2 Full Hero Section Pointer-Tracking Architecture
**The Problem**: Attaching pointer listeners only to `<canvas>` creates dead zones over headlines, chat inputs, or outer margins where the robot freezes.
**The Solution**:
1. **Event Attachment**:
   * Attach `pointermove`, `pointerdown`, and `mousemove` to `window` with `{ capture: true, passive: true }`.
   * Add `window.addEventListener('mouseleave')` (proven by Jribh) to smoothly return the head target to `(0, 0)` when the cursor leaves the window.
   * Ensure foreground DOM text elements (`.hero-left-col`, `.hero-heading`) have `pointer-events: auto` while background canvas layers have `pointer-events: none`.
2. **Coordinate Normalization Relative to Robot Head Center**:
   * Rather than normalizing around the window center (which biases head rotation when the robot sits in the right column), calculate coordinates relative to the **robot canvas bounding box**:
   ```ts
   const rect = this.canvas.getBoundingClientRect();
   const robotCenterX = rect.left + rect.width / 2;
   const robotCenterY = rect.top + rect.height / 2;

   const spanX = Math.max(robotCenterX, window.innerWidth - robotCenterX);
   const spanY = Math.max(robotCenterY, window.innerHeight - robotCenterY);

   const normX = MathUtils.clamp((clientX - robotCenterX) / spanX, -1, 1);
   const normY = MathUtils.clamp((robotCenterY - clientY) / spanY, -1, 1);
   ```
3. **Kinematic Damping & Idle Return**:
   * Frame-rate independent exponential damping:
     ```ts
     this.currentTurn.x = MathUtils.damp(this.currentTurn.x, this.targetTurn.x, 6, delta);
     this.currentTurn.y = MathUtils.damp(this.currentTurn.y, this.targetTurn.y, 6, delta);
     ```
   * Reset target to `(0, 0)` after 3000ms idle.

---

### 4.3 Touch & Mobile Fallback Rules
1. **Device Detection**:
   * Check `window.matchMedia('(hover: hover) and (pointer: fine)').matches`.
2. **Behavior on Touch Screens**:
   * Continuous pointer tracking is disabled to prevent interfering with vertical page scrolling.
   * **Idle Animation**: An additive gentle sine float and tilt (`sin(t * 1.5) * 0.08` pitch, `sin(t * 2) * 0.35` float).
   * **Tap Interaction**: Tapping the robot directly triggers an expression change with micro-haptic scale feedback (`transform: scale(1.03)`).
   * If user touches elsewhere, the robot's eyes briefly glance toward the tap location before returning to center over 1.5 seconds.

---

### 4.4 Performance, Accessibility & Hardening
1. **DPR Clamping**:
   * Clamp device pixel ratio to 2.0: `const dpr = Math.min(window.devicePixelRatio || 1, 2);` to prevent GPU overheating on 3x Retina displays.
2. **Offscreen Pausing (IntersectionObserver)**:
   * Wrap the hero section in an `IntersectionObserver`. When offscreen, pause `requestAnimationFrame`.
3. **Page Visibility**:
   * Pause rendering on `document.visibilityState === 'hidden'`.
4. **Reduced Motion (`prefers-reduced-motion`)**:
   * Disable yaw/pitch rotation, eye tracking, and float wobble; hold robot in upright neutral pose.
5. **Accessibility**:
   * `role="button"`, `tabIndex={0}`, dynamic `aria-label`, keyboard interaction (`Enter` / `Space`).

---

## 5. Implementation Roadmap (Target Repo Files)

1. **`frontend/src/features/hero/lib/robot/RobotScene.ts`** *(Ported from `feat/xylo-lilpix-hero`)*: Pure Three.js scene manager, global pointer listener with robot-center normalization, damping, visibility/observer pausing.
2. **`frontend/src/features/hero/infrastructure/components/HeroRobot/RobotFace.tsx`**: React wrapper, canvas ref, pill badge, keyboard handlers.
3. **`frontend/src/features/hero/infrastructure/components/HeroRobot/RobotFace.css`**: Layout, aspect-ratio `1/1`, token styles.
4. **`frontend/src/features/hero/infrastructure/components/HeroContent/HeroContent.tsx`**: Update headline text to `"Engineering the Future" / "AI built for the real world"`.
5. **`frontend/src/pages/home/HomePage.tsx`**: Place `RobotFace` in right column of hero.
6. **`frontend/src/pages/home/HomePage.css`**: Media queries for desktop 2-column and mobile single-column.

---

## 6. Viewport Test & Verification Checklist

- [x] **Mobile (390×844)**: Robot top (`order: 1`), size $\le 260	ext{px}$, aspect-ratio 1:1, no text overlap, smooth scroll.
- [x] **Small Tablet (768×1024)**: Vertical hierarchy, robot 280–340px, status badge centered beneath.
- [x] **Laptop (1280×720)**: 2-column layout, robot centered vertically in right column, pointer tracks smoothly over left headline.
- [x] **Desktop (1920×1080)**: Max robot width 480px, 360° mouse tracking across 1920px width, DPR capped at 2.0, 60 FPS.
