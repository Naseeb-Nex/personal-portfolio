export const TILE_SIZE = 76;
export const GLOBE_RADIUS = 244;
export const GLOBE_TEMPO = 7;
export const TILT_START = -14;
export const TURN_START = -25;
export const MIN_FRONT_OPACITY = 0.35;

const RAD = Math.PI / 180;
const GOLDEN = Math.PI * (3 - Math.sqrt(5));

export interface GlobeNode {
  x: number;
  y: number;
  z: number;
  lon: number;
  lat: number;
}

export function buildGlobeNodes(count: number): GlobeNode[] {
  const nodes: GlobeNode[] = [];
  for (let i = 0; i < count; i += 1) {
    const y = count > 1 ? 1 - (i / (count - 1)) * 2 : 0;
    const r = Math.sqrt(Math.max(0, 1 - y * y));
    const angle = GOLDEN * i;
    const x = Math.cos(angle) * r;
    const z = Math.sin(angle) * r;
    const lon = Math.atan2(x, z) / RAD;
    const lat = Math.asin(y) / RAD;
    nodes.push({ x, y, z, lon, lat });
  }
  return nodes;
}

export function formatTileTransform(node: GlobeNode, radius: number): string {
  return `rotateY(${node.lon}deg) rotateX(${-node.lat}deg) translate3d(0, 0, ${radius}px)`;
}

export function computeDepthOpacity(
  node: GlobeNode,
  sinTurn: number,
  cosTurn: number,
  sinTilt: number,
  cosTilt: number,
): number {
  const zy = -node.x * sinTurn + node.z * cosTurn;
  const depth = node.y * sinTilt + zy * cosTilt;
  const normalized = (depth + 1) / 2;
  return 0.07 + 0.93 * normalized * Math.sqrt(normalized);
}

export function clamp(val: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, val));
}

export { RAD };
