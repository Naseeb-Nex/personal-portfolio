/**
 * Data-driven robot anchor chain. Add future sections here:
 * each anchor has a DOM id ([data-robot-anchor]) and a scroll window
 * [from, to] in manifesto-pin-progress units (0..1) over which travel
 * between the previous anchor and this one completes.
 *
 * windows are in terms of sharedRobotStore.progress (manifesto pin 0..1).
 * Hero is the implicit start (index 0, always the current position before
 * first travel window).
 */
export interface RobotAnchorDef {
  id: string;
  /** pin-progress at which travel INTO this anchor starts */
  from: number;
  /** pin-progress at which travel INTO this anchor completes */
  to: number;
}

/**
 * Current chain:
 *  hero (start) -> manifesto (travel during approach + pin 0..0.3)
 * Future sections: append { id: 'work', from: X, to: Y } and give that
 * section's placeholder data-robot-anchor="work". The driver below picks
 * the active segment generically — no code change needed here beyond data.
 */
export const ROBOT_ANCHORS: RobotAnchorDef[] = [
  { id: 'manifesto', from: 0, to: 0.22 },
  { id: 'about', from: 1, to: 1 },
];
