import { EXPERIENCE_ENTRIES } from '../model/experience';

export const TIMELINE_VIEWBOX = '0 0 600 1200';

export const FAINT_GUIDE_Y = [800, 1000] as const;

export const TRAIL_DOTS = [
  { id: 'trail-5', r: 4 },
  { id: 'trail-4', r: 5.5 },
  { id: 'trail-3', r: 7 },
  { id: 'trail-2', r: 9 },
  { id: 'trail-1', r: 11.5 },
] as const;

const MOBILE_BREAKPOINT = 700;
const MIN_CARD_GAP = 24;

/**
 * Builds the C1-continuous SVG path scaled vertically by `ky` so uniform
 * `preserveAspectRatio="xMidYMid meet"` keeps balls round and labels unstretched.
 */
export function buildTimelinePathD(ky = 1): string {
  return `M -360,${-200 * ky} Q -187,${-92 * ky} -5,0 Q 450 ${230 * ky} 300 ${450 * ky} T 130 ${750 * ky} Q 100 ${850 * ky} 300 ${1000 * ky} T 150 ${1200 * ky}`;
}

export const TIMELINE_PATH_D = buildTimelinePathD(1);

/**
 * Computes the vertical scale factor `ky` needed so cards never overlap,
 * snaps card vertical centering to integer pixels, and returns `ky`.
 */
export function syncStageHeight(
  svgCol: HTMLElement | null,
  cards: HTMLElement[],
): number {
  if (!svgCol) return 1;

  if (window.innerWidth < MOBILE_BREAKPOINT) {
    svgCol.style.minHeight = '';
    cards.forEach((card) => {
      card.style.marginTop = '';
    });
    return 1;
  }

  svgCol.style.minHeight = '';
  const svgColWidth = svgCol.getBoundingClientRect().width;
  const maxCardHeight = cards.reduce(
    (max, card) => Math.max(max, card.offsetHeight),
    0,
  );
  const requiredHeight = (maxCardHeight + MIN_CARD_GAP) * 6;
  const targetHeight = Math.max(svgColWidth * 2, requiredHeight);
  svgCol.style.minHeight = `${Math.ceil(targetHeight)}px`;

  cards.forEach((card) => {
    card.style.marginTop = `${-Math.round(card.offsetHeight / 2)}px`;
  });

  const actualHeight = svgCol.getBoundingClientRect().height;
  return svgColWidth > 0 ? Math.max(1, actualHeight / (svgColWidth * 2)) : 1;
}

/**
 * Applies uniform `ky` scaling to the SVG viewBox, gradient, guides, labels,
 * nodes, rings, and curved path so circles stay round and text unstretched.
 */
export function applyStageScale(svg: SVGSVGElement | null, ky: number): void {
  if (!svg) return;

  svg.setAttribute('viewBox', `0 0 600 ${Math.round(1200 * ky)}`);

  const grad = svg.querySelector('#exp-spectrum-gradient');
  if (grad) grad.setAttribute('y2', String(1200 * ky));

  const guides = svg.querySelectorAll('.exp-guide-track, .exp-line-faint');
  const guideYs = [
    ...EXPERIENCE_ENTRIES.map((e) => e.guideY),
    ...FAINT_GUIDE_Y,
  ];
  guides.forEach((el, i) => {
    const baseY = guideYs[i];
    if (baseY !== undefined) {
      const y = baseY * ky;
      el.setAttribute('d', `M 10 ${y} 600 ${y}`);
    }
  });

  EXPERIENCE_ENTRIES.forEach((entry) => {
    const conn = svg.querySelector(`.exp-line0${entry.nodeNumber}`);
    if (conn) {
      conn.setAttribute(
        'd',
        `M ${entry.connectorStartX} ${entry.guideY * ky} 600 ${entry.guideY * ky}`,
      );
    }

    const label = svg.querySelector(`.exp-text0${entry.nodeNumber}`);
    if (label) {
      label.setAttribute('y', String(entry.guideY * ky - 10));
    }

    const ball = svg.querySelector(`.exp-ball0${entry.nodeNumber + 1}`);
    if (ball) {
      ball.setAttribute('cy', String(entry.guideY * ky + 1));
    }
  });

  const promoCy = String(600 * ky + 1);
  const pulseRing = svg.querySelector('.exp-promo-pulse-ring');
  if (pulseRing) pulseRing.setAttribute('cy', promoCy);
  const glowRing = svg.querySelector('.exp-present-glow-ring');
  if (glowRing) glowRing.setAttribute('cy', promoCy);

  const ball01 = svg.querySelector('.exp-ball01');
  if (ball01) ball01.setAttribute('cy', String(-200 * ky));
  svg.querySelectorAll('.exp-trail-dot').forEach((dot) => {
    dot.setAttribute('cy', String(-200 * ky));
  });

  const theLine = svg.querySelector('.exp-the-line');
  if (theLine) {
    theLine.setAttribute('d', buildTimelinePathD(ky));
  }
}

/**
 * Computes the normalized progress (0..1) along an SVG path where it passes
 * closest to each target (cx, cy) coordinate.
 */
export function findPathProgressAtPoints(
  pathEl: SVGPathElement | null,
  points: ReadonlyArray<{ cx: number; cy: number }>,
): number[] {
  if (!pathEl) return [0.2, 0.33, 0.46];
  const total = pathEl.getTotalLength();
  if (!total) return [0.2, 0.33, 0.46];

  const steps = 600;
  return points.map(({ cx, cy }) => {
    let bestLen = 0;
    let bestDist = Infinity;
    for (let i = 0; i <= steps; i++) {
      const len = (i / steps) * total;
      const pt = pathEl.getPointAtLength(len);
      const dist = (pt.x - cx) ** 2 + (pt.y - cy) ** 2;
      if (dist < bestDist) {
        bestDist = dist;
        bestLen = len;
      }
    }
    return bestLen / total;
  });
}
