export const TIMELINE_VIEWBOX = '0 0 600 1200';

// Starts off-screen left (x = -360, y = -200) with control point (-187, -92)
// collinear with (-5, 0) -> (450, 230) so the tangent at (-5, 0) is exact C1.
export const TIMELINE_PATH_D =
  'M -360,-200 Q -187,-92 -5,0 Q 450 230 300 450 T 130 750 Q 100 850 300 1000 T 150 1200';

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
 * Ensures the SVG stage column is tall enough on desktop so cards centered at
 * y = 201 / 401 / 601 (1/6, 2/6, 3/6 of 1200) never overlap each other, and
 * snaps card vertical centering to integer pixels to avoid subpixel blur.
 */
export function syncStageHeight(
  svgCol: HTMLElement | null,
  cards: HTMLElement[],
): void {
  if (!svgCol) return;

  if (window.innerWidth < MOBILE_BREAKPOINT) {
    svgCol.style.minHeight = '';
    cards.forEach((card) => {
      card.style.marginTop = '';
    });
    return;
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
