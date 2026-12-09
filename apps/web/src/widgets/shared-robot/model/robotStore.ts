/**
 * Module-level mutable store for the ONE shared robot.
 * Plain object outside React: ScrollTrigger writes `progress`,
 * SharedRobot reads it per frame, Manifesto writes stage via `scene`.
 * No React state, no per-tick re-renders.
 */
import type { RobotScene } from '../../hero/lib/robot';

export interface RobotFocus {
  yaw: number;
  pitch: number;
  lookX: number;
  lookY: number;
}

export interface RobotScreenRect {
  x: number;
  y: number;
  w: number;
  h: number;
}

export const sharedRobotStore: {
  scene: RobotScene | null;
  progress: number;
  focus: RobotFocus | null;
  computeFocus: ((p: number, robotRect: RobotScreenRect) => RobotFocus | null) | null;
} = {
  scene: null,
  progress: 0,
  focus: null,
  computeFocus: null,
};

const clamp = (v: number, min: number, max: number) => Math.min(max, Math.max(min, v));

export function aimAtElement(el: HTMLElement | null, robotRect: RobotScreenRect): RobotFocus | null {
  if (!el) return null;
  const tr = el.getBoundingClientRect();
  if (tr.width <= 0 || tr.height <= 0) return null;

  const rcx = robotRect.x + robotRect.w / 2;
  const rcy = robotRect.y + robotRect.h / 2;
  const tcx = tr.left + tr.width / 2;
  const tcy = tr.top + tr.height / 2;

  const dx = tcx - rcx;
  const dy = tcy - rcy;

  const vw = window.innerWidth || 1440;
  const vh = window.innerHeight || 900;
  const nx = clamp(dx / Math.max(110, vw * 0.28), -1, 1);
  const ny = clamp(-dy / Math.max(160, vh * 0.28), -1, 1);

  // Compensate for RobotScene camera offset VIEW = (16, 9, 44) (~+20deg yaw, +11deg pitch)
  const yaw = clamp(nx >= 0 ? 0.22 + nx * 0.51 : 0.22 + nx * 0.74, -0.58, 0.73);
  const pitch = clamp(-0.14 - ny * 0.30, -0.44, 0.35);
  const lookX = clamp(nx * 1.28, -1.35, 1.35);
  const lookY = clamp(ny * 0.90, -0.95, 0.95);

  return { yaw, pitch, lookX, lookY };
}
