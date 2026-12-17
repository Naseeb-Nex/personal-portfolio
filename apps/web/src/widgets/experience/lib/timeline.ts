export const TIMELINE_VIEWBOX = '0 0 600 1200';

export const TIMELINE_PATH_D =
  'M -5,0 Q 450 230 300 450 T 130 750 Q 100 850 300 1000 T 150 1200';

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
 * y = 201 / 401 / 601 (1/6, 2/6, 3/6 of 1200) never overlap each other.
 */
export function syncStageHeight(
  svgCol: HTMLElement | null,
  cards: HTMLElement[],
): void {
  if (!svgCol) return;

  if (window.innerWidth < MOBILE_BREAKPOINT) {
    svgCol.style.minHeight = '';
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
}
