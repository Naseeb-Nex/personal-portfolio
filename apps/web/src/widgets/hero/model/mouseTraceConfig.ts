import type { FluidSimOptions } from '../lib/FluidSim';

/**
 * Buttermax dual-FBO mouse-trace configuration adapted to the Hero
 * "Future" spectrum palette (DESIGN.md / global.css).
 */
export const MOUSE_TRACE_FLUID_CONFIG: Partial<FluidSimOptions> = {
  simRes: 128,
  curlStrength: 0,
  splatRadius: 0.45,
  splatForce: 12,
  pressureIterations: 10,
  velocityDissipation: 0.985,
  pressureDissipation: 0.8,
};

export const MOUSE_TRACE_CONFIG = {
  /** Resolution of the advected scalar dye field. */
  dyeRes: 512,
  /** Scale of the ping-pong pointer trail target relative to viewport px. */
  drawScale: 0.2,
  /** Minimum dimension for the ping-pong pointer trail target. */
  minDrawSize: 64,
  /** Per-frame (60fps-normalized) dye dissipation factor. */
  densityDissipation: 0.95,
  /** Per-frame (60fps-normalized) pointer trail persistence factor. */
  trailDecay: 0.94,
  /** Cursor position smoothing factor per 60fps frame. */
  cursorEase: 0.2,
  /** Cursor dot radius smoothing factor per 60fps frame. */
  sizeEase: 0.08,
  /** Pointer delta (px/frame) mapped to full trail dot size. */
  maxSpeedPx: 10,
  /** Pointer delta (px/frame) mapped to full dye splat radius. */
  maxSplatSpeedPx: 5,
  /** Dye splat radius ceiling in normalized UV height units. */
  maxSplatRadius: 0.125,
  /** Trail dot radius ceiling in normalized UV height units. */
  maxDotRadius: 0.042,
  /** Gap (seconds) after which a stroke restarts instead of connecting points. */
  strokeGapSec: 0.06,
  /** Seconds after pointer stops before offscreen trace passes go idle. */
  idleSleepSec: 2.5,
} as const;
