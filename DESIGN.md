---
name: Black Spectrum
description: Dark-mode-first aesthetic with a flat pure black background, restrained surface lifts, Framer-derived typography, and spectrum glow accents.
mode: dark
colors:
  dark:
    canvas: "#000000"
    surface-1: "#141414"
    surface-2: "#1c1c1c"
    hairline: "#262626"
    hairline-soft: "#1a1a1a"
    ink: "#ffffff"
    ink-muted: "#bdb8c0"
    ink-faint: "#3f3849"
    primary: "#ffffff"
    on-primary: "#000000"
    inverse-canvas: "#ffffff"
    inverse-ink: "#000000"
  light:
    canvas: "#ffffff"
    surface-1: "#f5f5f5"
    surface-2: "#ebebeb"
    hairline: "#e5e5e5"
    hairline-soft: "#f0f0f0"
    ink: "#000000"
    ink-muted: "#666666"
    ink-faint: "#999999"
    primary: "#000000"
    on-primary: "#ffffff"
    inverse-canvas: "#000000"
    inverse-ink: "#ffffff"
  spectrum:
    stop-1: "#FFE5F1"
    stop-2: "#F042FF"
    stop-3: "#7226FF"
    red: "#ff0a3c"
    coral: "#ff5577"
    magenta: "#d44df0"
    violet: "#6a4cf5"
    blue: "#0099ff"
    teal: "#1ee0c8"
    pink: "#fa7faa"
    lime: "#c2ef4e"
    violet-deep: "#422082"
  semantic:
    success: "#22c55e"
typography:
  fontFamily:
    display: "'Be Vietnam Pro', system-ui, -apple-system, sans-serif"
    body: "'Be Vietnam Pro', system-ui, -apple-system, sans-serif"
    support: "'Be Vietnam Pro', system-ui, -apple-system, sans-serif"
    mono: "monospace"
  scale:
    display-xxl:
      fontSize: "110px"
      fontWeight: 500
      lineHeight: 0.85
      letterSpacing: "-5.5px"
    display-xl:
      fontSize: "85px"
      fontWeight: 500
      lineHeight: 0.95
      letterSpacing: "-4.25px"
    display-lg:
      fontSize: "62px"
      fontWeight: 500
      lineHeight: 1.0
      letterSpacing: "-3.1px"
    display-md:
      fontSize: "32px"
      fontWeight: 500
      lineHeight: 1.13
      letterSpacing: "-1.0px"
    headline:
      fontSize: "22px"
      fontWeight: 700
      lineHeight: 1.2
      letterSpacing: "-0.8px"
    subhead:
      fontSize: "24px"
      fontWeight: 400
      lineHeight: 1.3
      letterSpacing: "-0.01px"
    body-lg:
      fontSize: "18px"
      fontWeight: 400
      lineHeight: 1.3
      letterSpacing: "-0.18px"
    body:
      fontSize: "15px"
      fontWeight: 400
      lineHeight: 1.3
      letterSpacing: "-0.15px"
    body-sm:
      fontSize: "14px"
      fontWeight: 500
      lineHeight: 1.4
      letterSpacing: "-0.14px"
    caption:
      fontSize: "13px"
      fontWeight: 500
      lineHeight: 1.2
      letterSpacing: "-0.13px"
    micro:
      fontSize: "12px"
      fontWeight: 400
      lineHeight: 1.2
      letterSpacing: "-0.12px"
    button:
      fontSize: "14px"
      fontWeight: 500
      lineHeight: 1.0
      letterSpacing: "-0.14px"
rounded:
  xs: "4px"
  sm: "6px"
  md: "10px"
  lg: "15px"
  xl: "20px"
  xxl: "30px"
  pill: "100px"
  full: "9999px"
spacing:
  hair: "1px"
  xxs: "4px"
  xs: "8px"
  sm: "12px"
  md: "15px"
  lg: "20px"
  xl: "30px"
  xxl: "40px"
  section: "96px"
components:
  button-primary:
    backgroundColor: "{colors.dark.primary}"
    textColor: "{colors.dark.on-primary}"
    borderRadius: "{rounded.pill}"
    padding: "10px 15px"
    activeScale: "shrink"
  button-secondary:
    backgroundColor: "{colors.dark.surface-1}"
    textColor: "{colors.dark.ink}"
    borderRadius: "{rounded.pill}"
  button-translucent:
    backgroundColor: "{colors.dark.surface-2}"
    borderRadius: "{rounded.xxl}"
    padding: "8px 14px"
  button-icon:
    borderRadius: "{rounded.full}"
    size: "40px"
    touchSize: "44px"
  card-standard:
    backgroundColor: "{colors.dark.surface-1}"
    borderRadius: "{rounded.xl}"
    padding: "{spacing.xxl}"
  card-small:
    borderRadius: "{rounded.lg}"
    padding: "{spacing.sm}"
  card-spotlight:
    borderRadius: "{rounded.xxl}"
    padding: "32px"
  input:
    borderRadius: "{rounded.md}"
    padding: "10px 14px"
  navbar:
    height: "56px"
---

# Black Spectrum Design System

## Overview
Black Spectrum is a dark-mode-first design system built on pure flat black canvas (`#000000`). Elevation and depth rely on subtle hairline borders and surface lifts (`#141414`, `#1c1c1c`) rather than drop shadows. Vibrant spectrum hues provide accent energy through hero capsules, spotlight cards, and a singular 15% opacity spectrum glow ring on hover.
- Exception: Manifesto → About scroll transition scrubs `--about-bg` from `#000000` through `#5C4B47` to `#F3ECE8` with inverted ink (`#0B0B0B`) and muted copy (`#4A4441`).

## Colors

### Dark Mode (Primary)
- `canvas`: `#000000` (flat pure black background)
- `surface-1`: `#141414` (lifted panel and standard card surface)
- `surface-2`: `#1c1c1c` (elevated control and secondary surface)
- `hairline`: `#262626` (structural border)
- `hairline-soft`: `#1a1a1a` (subtle divider)
- `ink`: `#ffffff` (primary text and high-contrast foreground)
- `ink-muted`: `#bdb8c0` (secondary body and supporting text)
- `ink-faint`: `#3f3849` (tertiary text and disabled indicators)
- `primary`: `#ffffff` (primary action foreground / high-contrast fill)
- `on-primary`: `#000000` (text on primary fill)
- `inverse-canvas`: `#ffffff`
- `inverse-ink`: `#000000`

### Light Mode
- `canvas`: `#ffffff`
- `ink`: `#000000`
- Spectrum accents and semantic colors remain identical.

### Gradient Palette (--gradient-spectrum)
- `--gradient-spectrum`: `linear-gradient(90deg, #FFE5F1 0%, #F042FF 50%, #7226FF 100%)`
- **Usage rule**: Applied **only** on capsules, spotlight cards, and the accent word (e.g. 'Future' in hero heading).
- **Contrast note**: Light pink start (`#FFE5F1`) on black has >10:1 contrast; darkest stop (`#7226FF`) on black has ~3:1 contrast which passes for large text / display headers.

### Spectrum Accents
- `stop-1`: `#FFE5F1` (light pink)
- `stop-2`: `#F042FF` (magenta)
- `stop-3`: `#7226FF` (violet)
- `lime`: `#c2ef4e` — Highlight chip only. Never use as button fill or body text.
- `violet-deep`: `#422082` — Spotlight card fill.

### Semantic
- `semantic-success`: `#22c55e`

## Typography
Framer-derived typographic scale with high display impact and tight tracking:
- Existing project fonts: `'Be Vietnam Pro'` for display, body, and supporting copy (system fallbacks: system-ui, -apple-system, sans-serif). Monospace stays for code (`monospace`).

### Scale Table
- `display-xxl`: 110px / Weight: 500 / Line-height: 0.85 / Letter-spacing: -5.5px
- `display-xl`: 85px / Weight: 500 / Line-height: 0.95 / Letter-spacing: -4.25px
- `display-lg`: 62px / Weight: 500 / Line-height: 1.00 / Letter-spacing: -3.1px
- `display-md`: 32px / Weight: 500 / Line-height: 1.13 / Letter-spacing: -1.0px
- `headline`: 22px / Weight: 700 / Line-height: 1.20 / Letter-spacing: -0.8px
- `subhead`: 24px / Weight: 400 / Line-height: 1.30 / Letter-spacing: -0.01px
- `body-lg`: 18px / Weight: 400 / Line-height: 1.30 / Letter-spacing: -0.18px
- `body`: 15px / Weight: 400 / Line-height: 1.30 / Letter-spacing: -0.15px
- `body-sm`: 14px / Weight: 500 / Line-height: 1.40 / Letter-spacing: -0.14px
- `caption`: 13px / Weight: 500 / Line-height: 1.20 / Letter-spacing: -0.13px
- `micro`: 12px / Weight: 400 / Line-height: 1.20 / Letter-spacing: -0.12px
- `button`: 14px / Weight: 500 / Line-height: 1.0 / Letter-spacing: -0.14px

## Layout & Spacing
- Base unit: 5px.
- Nav height: 56px fixed header height.
- Card padding: `lg` (20px) on pricing-style cards; `xl` (30px) on spotlight cards.
- Pill button padding: `10px 15px`.
- Section vertical padding: ~96px.

## Shapes / Border Radius
- `pill`: 100px (all primary text CTAs)
- `full`: 9999px (circular icon buttons, avatars)
- `xxl`: 30px (spotlight cards)
