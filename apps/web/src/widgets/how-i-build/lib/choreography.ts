import type { HowIBuildLayout } from '../model/howIBuild';

export interface CardPose {
  x: number;
  y: number;
  z: number;
  rx: number;
  ry: number;
  rz: number;
  scale: number;
  opacity: number;
  blur: number;
}

export interface StageState {
  introOpacity: number;
  gridCopyOpacity: number;
  listOpacity: number;
  activeRow: number;
  marqueeOpacity: number;
  marqueeX: number;
}

const clamp = (v: number, min: number, max: number) => Math.min(max, Math.max(min, v));
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const smooth = (t: number) => {
  const x = clamp(t, 0, 1);
  return x * x * (3 - 2 * x);
};
const range = (p: number, start: number, end: number) =>
  smooth((p - start) / Math.max(0.0001, end - start));

function lerpPose(a: CardPose, b: CardPose, t: number): CardPose {
  const k = smooth(t);
  return {
    x: lerp(a.x, b.x, k),
    y: lerp(a.y, b.y, k),
    z: lerp(a.z, b.z, k),
    rx: lerp(a.rx, b.rx, k),
    ry: lerp(a.ry, b.ry, k),
    rz: lerp(a.rz, b.rz, k),
    scale: lerp(a.scale, b.scale, k),
    opacity: lerp(a.opacity, b.opacity, k),
    blur: lerp(a.blur, b.blur, k),
  };
}

const SCATTER_SEEDS: ReadonlyArray<[number, number, number, number, number, number, number]> = [
  [-0.34, -0.25, -80, 12, -18, -10, 2.2],
  [0.02, -0.31, -180, -10, 14, 7, 3.0],
  [0.33, -0.22, 40, 8, 20, 11, 0.8],
  [-0.37, 0.04, 30, -12, -14, -7, 1.0],
  [0.35, 0.06, -120, 14, 18, -9, 2.5],
  [-0.28, 0.27, -40, -16, 12, 8, 1.6],
  [0.05, 0.29, 50, 9, -15, -6, 0.6],
  [0.31, 0.25, -160, -11, -22, 12, 2.8],
];

function scatterPose(i: number, p: number, vw: number, vh: number): CardPose {
  const [sx, sy, sz, rx, ry, rz, blur] = SCATTER_SEEDS[i];
  const drift = Math.sin(p * Math.PI * 3 + i * 1.1) * 10;
  return {
    x: sx * vw,
    y: sy * vh + drift,
    z: sz,
    rx,
    ry,
    rz,
    scale: 0.9,
    opacity: 0.94,
    blur,
  };
}

function ringPose(i: number, total: number, p: number, vw: number): CardPose {
  const radius = Math.min(410, vw * 0.29);
  const spin = range(p, 0.14, 0.32) * Math.PI * 0.7;
  const angle = (i / total) * Math.PI * 2 + spin;
  return {
    x: Math.sin(angle) * radius,
    y: -Math.cos(angle) * 34,
    z: Math.cos(angle) * radius - radius * 0.65,
    rx: -8,
    ry: (angle * 180) / Math.PI,
    rz: 0,
    scale: 0.76,
    opacity: 1,
    blur: 0,
  };
}

function tiltedGridPose(i: number, vw: number, vh: number): CardPose {
  const col = i % 4;
  const row = Math.floor(i / 4);
  const stepX = Math.min(272, vw * 0.19);
  const stepY = Math.min(380, vh * 0.425);
  const cx = -vw * 0.25 + (col - 1.5) * stepX;
  const cy = vh * 0.04 + (row - 0.5) * stepY;
  return {
    x: cx,
    y: cy,
    z: (col - 1.5) * -14 + (row - 0.5) * 12,
    rx: 12,
    ry: 16,
    rz: -6,
    scale: 0.92,
    opacity: 1,
    blur: 0,
  };
}

const LAYOUT_MODES: readonly HowIBuildLayout[] = [
  'carousel',
  'ring',
  'grid',
  'spotlight',
  'helix',
  'trail',
  'orbit',
  'deck',
];

function listPose(
  i: number,
  total: number,
  activeIdx: number,
  vw: number,
  vh: number,
): CardPose {
  const mode = LAYOUT_MODES[activeIdx] ?? 'carousel';
  const cx = mode === 'carousel' ? vw * 0.24 : vw * 0.21;
  const isActive = i === activeIdx;
  const rel = ((i - activeIdx + total + Math.floor(total / 2)) % total) - Math.floor(total / 2);

  let base: CardPose;

  switch (mode) {
    case 'carousel': {
      base = {
        x: cx + rel * Math.min(148, vw * 0.1),
        y: Math.abs(rel) * 10,
        z: -Math.abs(rel) * 95,
        rx: 0,
        ry: -rel * 16,
        rz: rel * 1.5,
        scale: 0.88,
        opacity: 0.62,
        blur: 0,
      };
      break;
    }
    case 'ring': {
      const a = ((i - activeIdx) / total) * Math.PI * 2;
      const r = Math.min(210, vw * 0.15);
      base = {
        x: cx + Math.sin(a) * r,
        y: -Math.cos(a) * Math.min(165, vh * 0.2),
        z: Math.cos(a) * 80 - 60,
        rx: 0,
        ry: Math.sin(a) * 18,
        rz: (Math.sin(a) * 12),
        scale: 0.74,
        opacity: 0.6,
        blur: 0,
      };
      break;
    }
    case 'grid': {
      const col = i % 2;
      const row = Math.floor(i / 2);
      base = {
        x: cx + (col - 0.5) * Math.min(210, vw * 0.145),
        y: (row - 1.5) * Math.min(145, vh * 0.17),
        z: (row - 1.5) * -35,
        rx: 14,
        ry: -18,
        rz: 4,
        scale: 0.7,
        opacity: 0.6,
        blur: 0,
      };
      break;
    }
    case 'spotlight': {
      base = {
        x: cx + rel * 58,
        y: Math.abs(rel) * 16,
        z: -Math.abs(rel) * 110 - 40,
        rx: 4,
        ry: -rel * 12,
        rz: rel * 4,
        scale: 0.78,
        opacity: 0.48,
        blur: 0,
      };
      break;
    }
    case 'helix': {
      const t = (i - activeIdx) * 0.72;
      base = {
        x: cx + Math.sin(t) * Math.min(180, vw * 0.12),
        y: (i - 3.5) * Math.min(54, vh * 0.065),
        z: Math.cos(t) * 110 - 60,
        rx: -8,
        ry: Math.sin(t) * 26,
        rz: -4,
        scale: 0.76,
        opacity: 0.58,
        blur: 0,
      };
      break;
    }
    case 'trail': {
      base = {
        x: cx + (i - 3.5) * Math.min(48, vw * 0.036),
        y: (i - 3.5) * Math.min(34, vh * 0.042),
        z: -Math.abs(i - activeIdx) * 65,
        rx: 10,
        ry: -14,
        rz: (i - 3.5) * 2.5,
        scale: 0.8,
        opacity: 0.58,
        blur: 0,
      };
      break;
    }
    case 'orbit': {
      const a = ((i - activeIdx) / total) * Math.PI * 2;
      const rxOrbit = Math.min(240, vw * 0.17);
      base = {
        x: cx + Math.sin(a) * rxOrbit,
        y: Math.cos(a) * 48,
        z: Math.cos(a) * 150 - 70,
        rx: 16,
        ry: (a * 180) / Math.PI * 0.35,
        rz: 0,
        scale: 0.78,
        opacity: 0.58,
        blur: 0,
      };
      break;
    }
    case 'deck':
    default: {
      base = {
        x: cx + (i - 3.5) * 22,
        y: (i - 3.5) * 8,
        z: -Math.abs(i - activeIdx) * 45,
        rx: 0,
        ry: -8,
        rz: (i - 3.5) * 4.5,
        scale: 0.84,
        opacity: 0.62,
        blur: 0,
      };
      break;
    }
  }

  if (isActive) {
    return {
      ...base,
      x: mode === 'ring' || mode === 'grid' ? base.x : cx,
      z: Math.max(base.z + 110, 95),
      scale: mode === 'spotlight' ? 1.08 : 0.98,
      opacity: 1,
      blur: 0,
    };
  }

  return base;
}

function stackPose(i: number): CardPose {
  const offset = i - 3.5;
  return {
    x: offset * 6,
    y: offset * 3,
    z: i * 16 - 40,
    rx: 0,
    ry: 0,
    rz: offset * 3.8,
    scale: 0.94,
    opacity: 1,
    blur: 0,
  };
}

export function computeCardPose(
  i: number,
  total: number,
  p: number,
  vw: number,
  vh: number,
): CardPose {
  if (p < 0.14) {
    return scatterPose(i, p, vw, vh);
  }
  if (p < 0.24) {
    return lerpPose(scatterPose(i, p, vw, vh), ringPose(i, total, p, vw), range(p, 0.14, 0.24));
  }
  if (p < 0.31) {
    return ringPose(i, total, p, vw);
  }
  if (p < 0.39) {
    return lerpPose(ringPose(i, total, p, vw), tiltedGridPose(i, vw, vh), range(p, 0.31, 0.39));
  }
  if (p < 0.47) {
    return tiltedGridPose(i, vw, vh);
  }
  if (p < 0.53) {
    return lerpPose(tiltedGridPose(i, vw, vh), listPose(i, total, 0, vw, vh), range(p, 0.47, 0.53));
  }
  if (p < 0.85) {
    const listP = (p - 0.53) / (0.85 - 0.53);
    const scaled = listP * (total - 1);
    const idxA = clamp(Math.floor(scaled), 0, total - 1);
    const idxB = clamp(idxA + 1, 0, total - 1);
    const frac = smooth(scaled - idxA);
    return lerpPose(listPose(i, total, idxA, vw, vh), listPose(i, total, idxB, vw, vh), frac);
  }
  if (p < 0.92) {
    return lerpPose(
      listPose(i, total, total - 1, vw, vh),
      stackPose(i),
      range(p, 0.85, 0.92),
    );
  }
  return stackPose(i);
}

export function computeStageState(p: number, total: number): StageState {
  const introOpacity = 1 - range(p, 0.08, 0.16);
  const gridCopyOpacity = range(p, 0.35, 0.41) * (1 - range(p, 0.46, 0.51));
  const listOpacity = range(p, 0.49, 0.54) * (1 - range(p, 0.84, 0.88));
  const listP = clamp((p - 0.53) / (0.85 - 0.53), 0, 1);
  const activeRow = clamp(Math.round(listP * (total - 1)), 0, total - 1);

  const marqueeProgress = clamp((p - 0.85) / 0.15, 0, 1);
  const marqueeOpacity = range(p, 0.85, 0.89) * (1 - range(p, 0.97, 1.0));
  const marqueeX = lerp(45, -115, marqueeProgress);

  return {
    introOpacity,
    gridCopyOpacity,
    listOpacity,
    activeRow,
    marqueeOpacity,
    marqueeX,
  };
}

export function progressForRow(rowIndex: number, total: number): number {
  if (total <= 1) return 0.53;
  return 0.53 + (rowIndex / (total - 1)) * (0.85 - 0.53);
}
