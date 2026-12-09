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
